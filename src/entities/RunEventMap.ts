import type { ListedRun } from '@/entities/ListedRun';
import type { Capture } from '@/entities/Capture';

export type RunEventMap = {
    run: ListedRun,
    screenshot: Capture
};