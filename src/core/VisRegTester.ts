import type { EventBus, Filesystem, IdGenerator } from '@littlemissrobot/highfive';
import Screenshotter from '@/core/Screenshotter';
import { UrlDiscoveryService } from '@/services/UrlDiscoveryService';
import { KeyValueStore } from '@/contracts/KeyValueStore';
import { ListingFilesystem } from '@/contracts/ListingFilesystem';
import UrlIdGenerator from '@/core/UrlIdGenerator';
import { RunComparer } from '@/core/RunComparer';
import { resolutionsOf } from '@/utils/projects';
import { Run } from '@/entities/Run';
import { ListedRun } from '@/entities/ListedRun';
import { ProjectRepository } from '@/core/ProjectRepository';
import { RunEventMap } from '@/entities/RunEventMap';
import { RunError } from '@/errors/RunError';

export class VisRegTester {
    private idGenerator: IdGenerator;
    private urlIdGenerator: UrlIdGenerator;
    private discovery: UrlDiscoveryService;
    private screenshotter: Screenshotter;
    private runStorage: KeyValueStore<Run>;
    private idStorage: KeyValueStore<string>;
    private runComparer: RunComparer;
    private projects: ProjectRepository;
    private events: EventBus<RunEventMap>;
    private filesystem: Filesystem & ListingFilesystem;

    constructor(
        idGenerator: IdGenerator,
        urlIdGenerator: UrlIdGenerator,
        discovery: UrlDiscoveryService,
        screenshotter: Screenshotter,
        runStorage: KeyValueStore<Run>,
        idStorage: KeyValueStore<string>,
        runComparer: RunComparer,
        projects: ProjectRepository,
        events: EventBus<RunEventMap>,
        filesystem: Filesystem & ListingFilesystem,
    ) {
        this.idGenerator = idGenerator;
        this.urlIdGenerator = urlIdGenerator;
        this.discovery = discovery;
        this.screenshotter = screenshotter;
        this.runStorage = runStorage;
        this.idStorage = idStorage;
        this.runComparer = runComparer;
        this.projects = projects;
        this.events = events;
        this.filesystem = filesystem;
    }

    public runEvents(): EventBus<RunEventMap> {
        return this.events;
    }

    public async run(url: string): Promise<Run> {
        const created = await this.createRun(url);
        return this.execute(created.id);
    }

    public async createRun(url: string): Promise<Run> {
        const parsed = this.parseUrl(url);
        await this.projects.ensure(parsed.href);
        const run: Run = {
            id: this.idGenerator.generate(),
            url: parsed.href,
            urlId: this.urlIdGenerator.generate(parsed.href),
            urlIds: [],
            urls: [],
            resolutions: [],
            failures: [],
            pending: [],
            captures: [],
            status: 'queued',
            createdAt: new Date().toISOString(),
            comparisons: [],
        };

        await this.runStorage.set(run.id, run);

        return run;
    }

    public async execute(runId: string): Promise<Run> {
        const existing = await this.readRun(runId);

        if (!existing) {
            throw RunError.notFound();
        }

        try {
            const started = performance.now();
            await this.save(existing, { status: 'running', activity: { step: 'scraping' } });

            const project = await this.projects.ensure(existing.url);
            const resolutions = resolutionsOf(project.resolutions);
            const baselineId = await this.idStorage.get(`${existing.urlId}_current`);
            const baseline = baselineId ? await this.readRun(baselineId) : undefined;
            const result = await this.discovery.discover({
                startUrl: existing.url,
                scan: project.scan,
                extraUrls: project.extraUrls,
                baselineUrls: baseline?.urls,
            });
            const urls = result.urls;
            if (!urls.length) throw new Error('No matching pages found. Check the URL selection and filters.');
            const urlIds = this.urlIdGenerator.forPages(urls, baseline);
            const discovered = performance.now();
            const total = urls.length * resolutions.length;

            let progress = await this.save(existing, {
                status: 'running',
                captures: [],
                mode: project.scan.mode,
                urlIds,
                urls,
                resolutions,
                pending: result.pending,
                failures: result.failures,
                activity: { step: 'capturing', done: 0, total },
            });

            await this.screenshotter.start({
                urls,
                urlIds,
                runId,
                resolutions,
                screenshotScript: project.screenshotScript,
                scan: project.scan,
                onCapture: async capture => {
                    const captures = [...(progress.captures ?? []), capture];
                    progress = await this.persist({
                        ...progress,
                        captures,
                        activity: { step: 'capturing', done: captures.length, total },
                    });
                    this.events.emit('screenshot', capture);
                },
            });
            const captured = performance.now();
            if (!progress.captures?.some(capture => capture.status === 'captured')) {
                throw new Error(progress.captures?.[0]?.message || 'All screenshots failed.');
            }
            await this.save(existing, { activity: { step: 'comparing' } });
            await this.idStorage.set(`${existing.urlId}_last`, runId);

            if (!await this.idStorage.has(`${existing.urlId}_current`)) {
                await this.idStorage.set(`${existing.urlId}_current`, runId);
            }

            const approvedRunId = baselineId ?? await this.idStorage.get(`${existing.urlId}_current`);

            if (!approvedRunId) {
                throw new Error('No approved run was found');
            }

            const comparisons = await this.runComparer.compare(approvedRunId, runId);

            return this.save(existing, {
                status: 'complete',
                timings: {
                    discoveryMs: Math.round(discovered - started),
                    captureMs: Math.round(captured - discovered),
                    comparisonMs: Math.round(performance.now() - captured),
                    totalMs: Math.round(performance.now() - started),
                },
                urlIds,
                urls,
                resolutions,
                pending: result.pending,
                failures: result.failures,
                baselineRunId: approvedRunId,
                comparisons,
                activity: undefined,
                error: undefined,
            });
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);

            try {
                const started = performance.now();

                await this.save(existing, { status: 'failed', error: message, activity: undefined });
            } catch (saveError) {
                console.error(saveError);
            }

            throw error;
        }
    }

    public async listRuns(): Promise<ListedRun[]> {
        const keys = await this.runStorage.keys();
        const runs = (await Promise.all(keys.map((key) => this.readRun(key))))
            .filter((run): run is Run => run !== undefined);

        runs.sort((left, right) => right.createdAt.localeCompare(left.createdAt));

        return Promise.all(runs.map(async (run) => ({
            run,
            approved: await this.isApproved(run),
        })));
    }

    public async getRun(runId: string): Promise<ListedRun | undefined> {
        let run = await this.readRun(runId);

        if (!run) {
            return undefined;
        }

        const awaitingStoredBaseline = run.comparisons.length === 0 && run.baselineRunId !== undefined;
        const needsComparison = awaitingStoredBaseline
            || run.comparisons.some((comparison) => comparison.message?.includes('dimensions must match'));

        if (
            needsComparison &&
            run.urlIds.length > 0 &&
            run.status === 'complete'
        ) {
            const baselineRunId = run.baselineRunId ?? await this.idStorage.get(`${run.urlId}_current`);

            if (baselineRunId && await this.runStorage.has(baselineRunId)) {
                const comparisons = await this.runComparer.compare(baselineRunId, run.id);
                run = await this.save(run, { comparisons, baselineRunId });
            }
        }

        return {
            run,
            approved: await this.isApproved(run),
        };
    }

    public async approve(runId: string): Promise<void> {
        const run = await this.readRun(runId);

        if (!run) {
            throw RunError.notFound();
        }

        if (run.status !== 'complete') {
            throw new RunError('Only a completed run can be approved.', 409);
        }

        await this.idStorage.set(`${run.urlId}_current`, run.id);
    }

    public async deleteRun(runId: string): Promise<void> {
        const run = await this.readRun(runId);

        if (!run) {
            throw RunError.notFound();
        }

        if (await this.isApproved(run)) {
            throw new RunError('The approved baseline cannot be deleted.', 409);
        }

        if (run.status === 'queued' || run.status === 'running') {
            throw new RunError('A run that is still executing cannot be deleted.', 409);
        }

        const keys = await this.runStorage.keys();

        for (const key of keys) {
            if (key === run.id) {
                continue;
            }

            const other = await this.readRun(key);

            if (other?.baselineRunId !== run.id) {
                continue;
            }

            await this.save(other, { baselineRunId: undefined, comparisons: [] });
            await this.filesystem.remove(`diffs/${other.id}`);
        }

        await this.runStorage.delete(run.id);
        await this.filesystem.remove(`runs/run-${run.id}`);
        await this.filesystem.remove(`diffs/${run.id}`);

        if (await this.idStorage.get(`${run.urlId}_last`) === run.id) {
            await this.idStorage.delete(`${run.urlId}_last`);
        }
    }

    private parseUrl(value: string): URL {
        let parsed: URL;

        try {
            parsed = new URL(value);
        } catch {
            throw new RunError('Enter a valid HTTP or HTTPS URL.', 400);
        }

        if (!['http:', 'https:'].includes(parsed.protocol)) {
            throw new RunError('Enter a valid HTTP or HTTPS URL.', 400);
        }

        parsed.hash = '';

        return parsed;
    }

    private async isApproved(run: Run): Promise<boolean> {
        return await this.idStorage.get(`${run.urlId}_current`) === run.id;
    }

    private async readRun(runId: string): Promise<Run | undefined> {
        const stored = await this.runStorage.get(runId);

        if (!stored) {
            return undefined;
        }

        return {
            id: stored.id,
            timings: stored.timings,
            mode: stored.mode,
            url: stored.url ?? stored.urls?.[0] ?? stored.urlId,
            urlId: stored.urlId,
            urlIds: stored.urlIds ?? [],
            urls: stored.urls ?? [],
            resolutions: stored.resolutions ?? [],
            failures: stored.failures ?? [],
            pending: stored.pending ?? [],
            captures: stored.captures ?? [],
            activity: stored.activity,
            status: stored.status ?? 'complete',
            error: stored.error,
            createdAt: stored.createdAt ?? '',
            baselineRunId: stored.baselineRunId,
            comparisons: stored.comparisons ?? [],
        };
    }

    private async save(base: Run, patch: Partial<Run>): Promise<Run> {
        const latest = await this.readRun(base.id);
        return this.persist({ ...(latest ?? base), ...patch });
    }

    private async persist(next: Run): Promise<Run> {
        await this.runStorage.set(next.id, next);

        this.events.emit('run', {
            run: next,
            approved: await this.isApproved(next),
        });

        return next;
    }
}