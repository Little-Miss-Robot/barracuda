import type { Run } from '@/entities/Run';
import type { RunActivity } from '@/entities/RunActivity';
import { RunJob } from '@/jobs/RunJob';

type ActiveJob = {
    job: RunJob;
    result: Promise<Run>;
};

export class RunJobManager {
    private active = new Map<string, ActiveJob>();

    /**
     * Execute a job for the given run ID.
     * @param runId 
     * @param perform 
     * @returns {Promise<Run>}
     */
    public execute(runId: string, perform: (job: RunJob) => Promise<Run>): Promise<Run> {
        // Get the existing active job for the run ID, if any.
        const existing = this.active.get(runId);
        
        // If there is an existing active job for this run ID, return its result.
        if (existing) {
            return existing.result;
        }

        // Create a new job for the run ID.
        const job = new RunJob(runId);
        
        // Execute the provided operation and ensure cleanup after completion.
        const result = Promise.resolve().then(() => perform(job)).finally(() => {
            job.activity = undefined;
            
            if (this.active.get(runId)?.job === job) {
                this.active.delete(runId);
            }
        });

        // Store the new job and its result as the active job for this run ID.
        this.active.set(runId, { job, result });

        return result;
    }

    /**
     * Cancel the active job for a given run ID.
     * @param runId 
     * @param onInterrupted 
     * @returns {Promise<Run> | undefined}
     */
    public cancel(runId: string, onInterrupted?: () => Promise<Run>): Promise<Run> | undefined {
        // Get the currently active job, if any.
        const active = this.active.get(runId);
        
        if (active) {
            active.job.cancel();

            return active.result;
        }

        // Reserve the ID while cancelling a record left behind by a previous process.
        if (onInterrupted) {
            return this.execute(runId, onInterrupted);
        }
    }

    /**
     * Get the activity of the active job for a given run ID.
     * @param runId 
     * @returns {RunActivity | undefined}
     */
    public getActivity(runId: string): RunActivity | undefined {
        return this.active.get(runId)?.job.activity;
    }

    /**
     * Check if there is an active job for the given run ID.
     * @param runId 
     * @returns {boolean} 
     */
    public isActive(runId: string): boolean {
        return this.active.has(runId);
    }
}
