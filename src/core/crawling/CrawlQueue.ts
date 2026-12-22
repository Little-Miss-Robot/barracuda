import type { CrawlFailure, CrawlResult } from '@/entities/Discovery';
import type { ScanSettings } from '@/entities/Scan';
import { matchesGlob } from 'node:path';
import { normalizePageUrl } from '@/utils/url';
import { validateCrawlSettings } from '@/validation/scan';

export class CrawlQueue {
    private urls: string[] = [];
    private seen = new Set<string>();
    private processed = 0;

    public readonly start: URL;

    constructor(startUrl: string, private readonly scan: ScanSettings) {
        validateCrawlSettings(scan);
        this.start = normalizePageUrl(startUrl, startUrl, scan.ignoreQuery);
    }

    public get total(): number {
        return Math.min(this.urls.length, this.scan.maxPages);
    }

    public get completed(): number {
        return this.processed;
    }

    public get isFull(): boolean {
        return this.urls.length >= this.scan.maxPages;
    }

    /** Keep discoveries beyond the selection limit so the UI can list pending pages. */
    public add(value: string): boolean {
        let url: URL;
        try {
            url = normalizePageUrl(value, this.start.href, this.scan.ignoreQuery);
        } catch {
            return false;
        }

        if (url.origin !== this.start.origin || this.seen.has(url.href) || !this.matchesPage(url)) {
            return false;
        }

        this.seen.add(url.href);
        this.urls.push(url.href);
        return true;
    }

    private matchesPage(url: URL): boolean {
        const { include, exclude } = this.scan;
        const matches = (pattern: string) => matchesGlob(url.pathname, pattern);

        return !exclude.some(matches) && (!include.length || include.some(matches));
    }

    public addAll(values: string[]): void {
        for (const value of values) this.add(value);
    }

    /** Reading a batch never advances the cursor before its requests finish. */
    public nextBatch(): string[] {
        return this.urls.slice(this.processed, Math.min(this.processed + this.scan.concurrency, this.total));
    }

    public completeBatch(count: number): void {
        if (!Number.isInteger(count) || count < 1 || count > this.scan.concurrency || this.processed + count > this.total) {
            throw new RangeError('Invalid completed batch size.');
        }
        this.processed += count;
    }

    public result(failures: CrawlFailure[] = []): CrawlResult {
        return {
            urls: this.urls.slice(0, this.total),
            pending: this.urls.slice(this.total),
            failures: [...failures],
        };
    }
}
