import type { z } from 'zod';
import type { createScanSettingsSchema } from '@/validation/scan';

export type ScanSettings = z.infer<ReturnType<typeof createScanSettingsSchema>>;

export type Timings = {
    discoveryMs: number;
    captureMs: number;
    comparisonMs: number;
    totalMs: number;
};
