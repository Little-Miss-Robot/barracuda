import { InMemoryEventBus } from '@littlemissrobot/highfive';
import type { RunRepository } from '@/core/RunRepository';
import type { Run } from '@/entities/Run';
import type { RunEventMap } from '@/entities/RunEventMap';

export class RunEvents extends InMemoryEventBus<RunEventMap> {
    constructor(private readonly runs: RunRepository) {
        super();
    }

    public async changed(run: Run): Promise<void> {
        try {
            this.emit('run', { 
                run,
                approved: await this.runs.isApproved(run),
            });
        } catch (error) {
            console.error('Could not read approval for the run event', error);
        }
    }

    public override emit<K extends keyof RunEventMap>(event: K, payload: RunEventMap[K]): void {
        try {
            super.emit(event, payload);
        } catch (error) {
            // An observer cannot undo a persisted change.
            console.error(error);
        }
    }
}
