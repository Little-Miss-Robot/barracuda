import type { ScanSettings } from '@/entities/Scan';

export const modes = {
    crawl: { label: 'Crawl links', description: 'Follow internal links from the project URL.' },
    sitemap: { label: 'XML sitemap', description: 'Read the page list from a sitemap on this site.' },
    custom: { label: 'Custom URLs', description: 'Capture only the paths or URLs you enter.' },
    baseline: { label: 'Approved baseline', description: 'Repeat the exact page list of the approved run.' },
};

export function discoverySummary(scan: ScanSettings) {
    const name = modes[scan.mode].label;

    if (scan.mode === 'baseline') {
        return name;
    }

    if (scan.mode === 'custom') {
        return name + ' · ' + scan.customUrls.length + ' selected';
    }

    return name + ' · up to ' + scan.maxPages + ' discovered pages';
}
