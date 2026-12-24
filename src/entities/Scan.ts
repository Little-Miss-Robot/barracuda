export type ScanSettings = {
    mode: 'crawl' | 'custom' | 'sitemap' | 'baseline';
    customUrls: string[];
    sitemapUrl: string;
    maxPages: number;
    concurrency: number;
    include: string[];
    exclude: string[];
    ignoreQuery: boolean;
    timeoutMs: number;
    delayMs: number;
    fullPage: boolean;
};

export type Timings = {
    discoveryMs: number;
    captureMs: number;
    comparisonMs: number;
    totalMs: number;
};
