import type { VisRegTester } from '@/core/VisRegTester';
import type { ListedRun } from '@/entities/ListedRun';
import { RunError } from '@/errors/RunError';

export class RunsService {
    constructor(private readonly tester: VisRegTester) {}

    public list(): Promise<ListedRun[]> {
        return this.tester.listRuns();
    }

    public async get(runId: string): Promise<ListedRun> {
        const details = await this.tester.getRun(runId);

        if (!details) {
            throw RunError.notFound();
        }

        return details;
    }

    /** Return the queued run immediately while capture continues in the background. */
    public async create(url: string): Promise<ListedRun> {
        const run = await this.tester.createRun(url);

        void this.tester.execute(run.id).catch(error => console.error(error));

        return { run, approved: false };
    }

    public async approve(runId: string): Promise<ListedRun> {
        await this.tester.approve(runId);

        return this.get(runId);
    }

    public delete(runId: string): Promise<void> {
        return this.tester.deleteRun(runId);
    }
}
