import type { CrawlFailure } from '@/entities/Discovery';
import type { Capture } from '@/entities/Capture';
import type { PageComparison } from '@/entities/PageComparison';
import type { Resolution } from '@/entities/Resolution';
import type { RunActivity } from '@/entities/RunActivity';
import type { RunStatus } from '@/entities/RunStatus';
import { ScanSettings, Timings } from '@/entities/Scan';

export type Run = {
    retryOf?: string;
    timings?: Timings;
    mode?: ScanSettings['mode'];
    id: string;
    url: string;
    urlId: string;
    urlIds: string[];
    urls: string[];
    resolutions?: Resolution[];
    failures: CrawlFailure[];
    pending: string[];
    captures?: Capture[];
    activity?: RunActivity;
    status: RunStatus;
    error?: string;
    createdAt: string;
    baselineRunId?: string;
    comparisons: PageComparison[];
};