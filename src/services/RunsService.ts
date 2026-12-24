import type { VisRegTester } from '@/core/VisRegTester';
import type { ListedRun } from '@/entities/ListedRun';
import { RunError } from '@/errors/RunError';

export class RunsService {
    constructor(private readonly tester: VisRegTester) {}

    /**
     * Get all runs with their baseline approval status.
     * @returns {Promise<ListedRun[]>}
     */
    public list(): Promise<ListedRun[]> {
        return this.tester.listRuns();
    }

    /**
     * Get a single run by ID.
     * @param runId
     * @returns {Promise<ListedRun>}
     */
    public async get(runId: string): Promise<ListedRun> {
        const details = await this.tester.getRun(runId);

        if (!details) {
            throw RunError.notFound();
        }

        return details;
    }

    /**
     * Return the queued run immediately while capture continues in the background.
     * @param url
     * @returns {Promise<ListedRun>}
     */
    public async create(url: string): Promise<ListedRun> {
        const run = await this.tester.createRun(url);

        void this.tester.execute(run.id).catch(error => console.error(error));

        return { run, approved: false };
    }

    /**
     * Stop a queued or running scan and wait for browser cleanup.
     * @param runId
     * @returns {Promise<ListedRun>}
     */
    public async cancel(runId: string): Promise<ListedRun> {
        await this.tester.cancel(runId);
        return this.get(runId);
    }

    /**
     * Preserve successful captures and retry failed pages in a separate run.
     * @param runId
     * @returns {Promise<ListedRun>}
     */
    public async retry(runId: string): Promise<ListedRun> {
        const { run: source } = await this.get(runId);
        if (!['complete', 'failed'].includes(source.status)
            || (!source.failures.length && !source.captures?.some(item => item.status === 'failed'))) {
            throw new RunError('No failed pages to retry.', 409);
        }
        const run = await this.tester.createRun(source.url);
        void this.tester.execute(run.id, source).catch(error => console.error(error));
        return { run, approved: false };
    }

    /**
     * Set a completed run as the project baseline and return its updated details.
     * @param runId
     * @returns {Promise<ListedRun>}
     */
    public async approve(runId: string): Promise<ListedRun> {
        await this.tester.approve(runId);

        return this.get(runId);
    }

    /**
     * Delete a run and its stored images.
     * @param runId
     * @returns {Promise<void>}
     */
    public delete(runId: string): Promise<void> {
        return this.tester.deleteRun(runId);
    }
}
