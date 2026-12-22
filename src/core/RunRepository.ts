import type { ListingFilesystem } from '@/contracts/ListingFilesystem';
import { serializeByKey } from '@/utils/serializeByKey';
import type { KeyValueStore } from '@/contracts/KeyValueStore';
import type { Run } from '@/entities/Run';
import type { PageComparison } from '@/entities/PageComparison';
import type { Timings } from '@/entities/Scan';
import { ProjectError } from '@/errors/ProjectError';
import { runIdPattern } from '@/utils/projects';
import { RunError } from '@/errors/RunError';

export class RunRepository {
    private readonly write = serializeByKey();

    public readonly withProject = serializeByKey();

    constructor(
        private readonly storage: KeyValueStore<Run>,
        private readonly references: KeyValueStore<string>,
        private readonly filesystem: ListingFilesystem,
    ) {}

    public async find(id: string): Promise<Run | undefined> {
        const stored = await this.storage.get(id);
        return stored && this.hydrate(stored);
    }

    public async get(id: string): Promise<Run> {
        const run = await this.find(id);
        if (!run) throw RunError.notFound();
        return run;
    }

    public async list(): Promise<Run[]> {
        const keys = await this.storage.keys();
        const runs = await Promise.all(keys.map(id => this.find(id)));
        return runs.filter(run => run !== undefined)
            .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
    }

    public exists(id: string): Promise<boolean> {
        return this.storage.has(id);
    }

    public save(run: Run): Promise<Run> {
        return this.write(run.id, async () => {
            await this.storage.set(run.id, run);
            return run;
        });
    }

    public update(id: string, patch: Partial<Run>): Promise<Run> {
        return this.write(id, async () => {
            const run = { ...await this.get(id), ...patch, id };
            await this.storage.set(id, run);
            return run;
        });
    }

    public complete(
        run: Run,
        baselineId: string | undefined,
        comparisons: PageComparison[],
        timings: Timings,
    ): Promise<Run> {
        return this.withProject(run.urlId, async () => {
            // A previous baseline may have been replaced and deleted during the scan.
            const removed = baselineId !== undefined && !await this.exists(baselineId);
            if (removed) await this.filesystem.remove(`diffs/${run.id}`);

            const approveFirst = !baselineId && !comparisons.some(item => item.status === 'error')
                && !await this.getApproved(run.urlId);
            const previousLatest = approveFirst ? await this.getLatest(run.urlId) : undefined;

            const saved = await this.update(run.id, {
                status: 'complete',
                timings,
                baselineRunId: removed ? undefined : baselineId ?? run.id,
                comparisons: removed ? [] : comparisons,
                activity: undefined,
                error: undefined,
            });
            await this.setLatest(run.urlId, run.id);
            if (approveFirst) await this.approveFirstRun(saved, previousLatest);
            return saved;
        });
    }

    private async approveFirstRun(run: Run, previousLatest?: string): Promise<void> {
        try {
            await this.setApproved(run.urlId, run.id);
        } catch (error) {
            // Restore the pointer before the executor marks the run as failed.
            try {
                if (previousLatest) await this.setLatest(run.urlId, previousLatest);
                else await this.clearLatest(run.urlId);
            } catch (rollbackError) {
                // Latest still points at this completed run. Keep it complete and unapproved.
                console.error('Could not approve the first run or restore the latest run', error, rollbackError);
                return;
            }
            throw error;
        }
    }

    public async delete(id: string): Promise<Run[]> {
        const { urlId } = await this.get(id);
        return this.withProject(urlId, async () => {
            const run = await this.get(id);
            if (await this.isApproved(run)) {
                throw new RunError('The approved baseline cannot be deleted.', 409);
            }
            if (run.status === 'queued' || run.status === 'running') {
                throw new RunError('A run that is still executing cannot be deleted.', 409);
            }

            const invalidated: Run[] = [];
            for (const other of await this.list()) {
                if (other.id === id || other.baselineRunId !== id) continue;
                invalidated.push(await this.update(other.id, { baselineRunId: undefined, comparisons: [] }));
                await this.filesystem.remove(`diffs/${other.id}`);
            }

            await this.removeRecord(id);
            if (await this.getLatest(urlId) === id) await this.clearLatest(urlId);
            return invalidated;
        });
    }

    public async deleteProjectRuns(urlId: string): Promise<void> {
        const runs = (await this.list()).filter(run => run.urlId === urlId && runIdPattern.test(run.id));
        if (runs.some(run => run.status === 'running' || run.status === 'queued')) {
            throw new ProjectError('A project with active runs cannot be deleted.', 409);
        }
        for (const run of runs) await this.removeRecord(run.id);
        await this.clearReferences(urlId);
    }

    private async removeRecord(id: string): Promise<void> {
        await this.write(id, () => this.storage.delete(id));
        await this.filesystem.remove(`runs/run-${id}`);
        await this.filesystem.remove(`diffs/${id}`);
    }

    public async approve(id: string): Promise<void> {
        const { urlId } = await this.get(id);
        await this.withProject(urlId, async () => {
            const run = await this.get(id);
            if (run.status !== 'complete') {
                throw new RunError('Only a completed run can be approved.', 409);
            }
            await this.setApproved(urlId, id);
        });
    }

    public async isApproved(run: Run): Promise<boolean> {
        return await this.getApproved(run.urlId) === run.id;
    }

    public getApproved(urlId: string): Promise<string | undefined> {
        return this.references.get(this.approvedKey(urlId));
    }

    public setApproved(urlId: string, id: string): Promise<void> {
        return this.references.set(this.approvedKey(urlId), id);
    }

    public getLatest(urlId: string): Promise<string | undefined> {
        return this.references.get(this.latestKey(urlId));
    }

    public setLatest(urlId: string, id: string): Promise<void> {
        return this.references.set(this.latestKey(urlId), id);
    }

    public clearLatest(urlId: string): Promise<void> {
        return this.references.delete(this.latestKey(urlId));
    }

    public async clearReferences(urlId: string): Promise<void> {
        await this.references.delete(this.approvedKey(urlId));
        await this.clearLatest(urlId);
    }

    private approvedKey(urlId: string): string {
        return `${urlId}_current`;
    }

    private latestKey(urlId: string): string {
        return `${urlId}_last`;
    }

    private hydrate(stored: Run): Run {
        return {
            ...stored,
            url: stored.url ?? stored.urls?.[0] ?? stored.urlId,
            urlIds: stored.urlIds ?? [],
            urls: stored.urls ?? [],
            resolutions: stored.resolutions ?? [],
            failures: stored.failures ?? [],
            pending: stored.pending ?? [],
            captures: stored.captures ?? [],
            status: stored.status ?? 'complete',
            createdAt: stored.createdAt ?? '',
            comparisons: stored.comparisons ?? [],
        };
    }
}
