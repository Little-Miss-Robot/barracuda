import type { IdGenerator } from '@littlemissrobot/highfive';
import type { ProjectRepository } from '@/core/ProjectRepository';
import type { RunComparer } from '@/core/RunComparer';
import type { RunEvents } from '@/core/RunEvents';
import type { RunExecutor } from '@/core/RunExecutor';
import type { RunRepository } from '@/core/RunRepository';
import type UrlIdGenerator from '@/core/UrlIdGenerator';
import type { ListedRun } from '@/entities/ListedRun';
import type { Run } from '@/entities/Run';
import { RunError } from '@/errors/RunError';
import type { RunJobManager } from '@/jobs/RunJobManager';
import { normalizePageUrl } from '@/utils/url';

export class VisRegTester {
    private idGenerator: IdGenerator;
    private urlIdGenerator: UrlIdGenerator;
    private runs: RunRepository;
    private projects: ProjectRepository;
    private executor: RunExecutor;
    private comparer: RunComparer;
    private jobs: RunJobManager;
    private events: RunEvents;

    constructor(
        idGenerator: IdGenerator,
        urlIdGenerator: UrlIdGenerator,
        runs: RunRepository,
        projects: ProjectRepository,
        executor: RunExecutor,
        comparer: RunComparer,
        jobs: RunJobManager,
        events: RunEvents,
    ) {
        this.idGenerator = idGenerator;
        this.urlIdGenerator = urlIdGenerator;
        this.runs = runs;
        this.projects = projects;
        this.executor = executor;
        this.comparer = comparer;
        this.jobs = jobs;
        this.events = events;
    }

    /**
     * Run a visual regression test for the given URL.
     * @param url
     * @returns {Promise<Run>}
     */
    public async run(url: string): Promise<Run> {
        const created = await this.createRun(url);

        return this.execute(created.id);
    }

    /**
     * Create a new run for the given URL.
     * @param url
     * @returns {Promise<Run>}
     */
    public async createRun(url: string): Promise<Run> {
        const parsed = this.parseUrl(url);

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

        return this.projects.addRun(run);
    }

    /**
     * Execute a run by its ID.
     * @param runId
     * @param retry
     * @returns {Promise<Run>}
     */
    public execute(runId: string, retry?: Run): Promise<Run> {
        return this.jobs.execute(runId, job => this.executor.execute(job, retry));
    }

    /**
     * Cancel an ongoing run by its ID.
     * @param runId
     * @returns {Promise<void>}
     */
    public async cancel(runId: string): Promise<void> {
        await this.jobs.cancel(runId, () => this.executor.cancelInterrupted(runId));
    }

    /**
     * List all runs.
     * @returns {Promise<ListedRun[]>}
     */
    public async listRuns(): Promise<ListedRun[]> {
        const runs = await this.runs.list();

        return Promise.all(runs.map(run => this.describe(run)));
    }

    /**
     * Get a specific run by its ID.
     * @param runId
     * @returns {Promise<ListedRun | undefined>}
     */
    public async getRun(runId: string): Promise<ListedRun | undefined> {
        const run = await this.runs.find(runId);
        if (!run) return undefined;

        const repaired = await this.comparer.repairComparisons(run);
        if (repaired) await this.events.changed(repaired);

        return this.describe(repaired ?? run);
    }

    /**
     * Approve a run by its ID.
     * @param runId
     * @returns {Promise<void>}
     */
    public approve(runId: string): Promise<void> {
        return this.runs.approve(runId);
    }

    /**
     * Delete a run by its ID.
     * @param runId
     * @returns {Promise<void>}
     */
    public async deleteRun(runId: string): Promise<void> {
        if (this.jobs.isActive(runId)) {
            throw new RunError('A run that is still executing cannot be deleted.', 409);
        }
        const invalidated = await this.runs.delete(runId);

        for (const run of invalidated) {
            await this.events.changed(run);
        }
    }

    private parseUrl(value: string): URL {
        try {
            return normalizePageUrl(value);
        } catch {
            throw new RunError('Enter a valid HTTP or HTTPS URL.', 400);
        }
    }

    private async describe(run: Run): Promise<ListedRun> {
        const activity = this.jobs.getActivity(run.id);

        return {
            run: activity ? { ...run, activity } : run,
            approved: await this.runs.isApproved(run),
        };
    }
}
