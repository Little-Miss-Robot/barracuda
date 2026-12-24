import { Resolution } from '@/entities/Resolution';

import type { ScanSettings } from '@/entities/Scan';

export type Project = {
    urlId: string;
    url: string;
    scan: ScanSettings;
    name: string;
    resolutions: Resolution[];
    extraUrls: string[];
    screenshotScript: string;
};