import type { Resolution } from '@/entities/Resolution';

export type CaptureStatus = 'captured' | 'failed';

export type Capture = {
    url: string
    urlId: string
    resolution: Resolution
    status: CaptureStatus
    message?: string
};
