import type { RunActivity } from '@/entities/RunActivity';
import { RunError } from '@/errors/RunError';

export class RunJob {
    private state: 'running' | 'cancelled' | 'finishing' = 'running';
    public activity?: RunActivity;
    public runId: string;

    constructor(runId: string) {
        this.runId = runId;
    }

    /**
     * Get the cancelled state of the run.
     * @returns {boolean} 
     */
    public get cancelled(): boolean {
        return this.state === 'cancelled';
    }

    /**
     * Cancel the run if it is not already finishing.
     * @returns {void} 
     */
    public cancel(): void {
        if (this.state === 'finishing') {
            throw new RunError('This run is finishing.', 409);
        }

        this.state = 'cancelled';
        this.activity = undefined;
    }

    /**
     * Record a checkpoint for the run with the given activity.
     * @param activity 
     */
    public checkpoint(activity?: RunActivity): void {
        if (this.cancelled) {
            throw new RunError('Scan cancelled.', 409);
        }

        this.activity = activity;
    }

    /**
     * Finish the run by recording a final checkpoint and setting the state to 'finishing'.
     * @returns {void} 
     */
    public finish(): void {
        this.checkpoint();
        this.state = 'finishing';
    }
}