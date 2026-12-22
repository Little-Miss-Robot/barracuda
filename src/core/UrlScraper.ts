import { chromium, type BrowserContext } from 'playwright';
import type { ScanSettings } from '@/entities/Scan';
import { defaults, matchesPage, pageUrl } from '@/utils/scan';
import { mergeUrls } from '@/utils/projects';

export interface ScraperResult {
    urls: string[];
    failures: Array<{ url: string; message: string }>;
    pending: string[];
}

export class UrlScraper {
    constructor(private readonly options: { maxPages?: number; timeout?: number; readySelector?: string } = {}) {}

    async discover(base: string, scan: ScanSettings, extra: string[], baseline?: string[]): Promise<ScraperResult> {
        if (scan.mode === 'baseline') {
            if (!baseline?.length) throw new Error('Approve a baseline before reusing its URLs.');
            return { urls: baseline, failures: [], pending: [] };
        }
        if (scan.mode === 'custom') {
            const urls = scan.customUrls.map(value => pageUrl(value, base, scan.ignoreQuery).href);
            return { urls: [...new Set(urls)], failures: [], pending: [] };
        }

        const result = await this.scrape(base, scan);
        result.urls = mergeUrls(result.urls, extra.map(value => pageUrl(value, base, scan.ignoreQuery).href));
        const selected = new Set(result.urls);
        result.pending = result.pending.filter(url => !selected.has(url));
        return result;
    }

    async scrape(startUrl: string, scan = {
        ...defaults(4),
        maxPages: this.options.maxPages ?? 100,
        timeoutMs: this.options.timeout ?? 30000,
    }): Promise<ScraperResult> {
        const start = pageUrl(startUrl, startUrl, scan.ignoreQuery);
        if (!Number.isInteger(scan.maxPages) || scan.maxPages < 1) throw new Error('Invalid page limit.');
        const browser = await chromium.launch();
        try {
            const context = await browser.newContext({ serviceWorkers: 'block' });
            const failures: ScraperResult['failures'] = [];
            const queue: string[] = [];
            const seen = new Set<string>();
            function enqueue(value: string) {
                let url: URL;
                try {
                    url = pageUrl(value, start.href, scan.ignoreQuery);
                } catch {
                    return;
                }
                if (url.origin !== start.origin || seen.has(url.href) || !matchesPage(url, scan)) return;
                seen.add(url.href);
                queue.push(url.href);
            }

            if (scan.mode === 'sitemap') {
                await this.sitemap(context, start, scan, enqueue, () => queue.length >= scan.maxPages);
            } else {
                await context.route('**/*', route =>
                    ['image', 'media', 'font'].includes(route.request().resourceType())
                        ? route.abort() : route.continue());
                enqueue(start.href);
                // Even when filtered out, the seed supplies links to matching pages.
                if (!queue.length) {
                    const seed = await this.links(context, start.href, start.origin, scan.timeoutMs);
                    seed.links.forEach(enqueue);
                    if (seed.failure) failures.push(seed.failure);
                }
                let index = 0;
                while (index < Math.min(queue.length, scan.maxPages)) {
                    const batch = queue.slice(index, Math.min(index + scan.concurrency, scan.maxPages));
                    const results = await Promise.all(batch.map(url =>
                        this.links(context, url, start.origin, scan.timeoutMs)));
                    // Merge in discovery order, independent of network response order.
                    for (const result of results) {
                        result.links.forEach(enqueue);
                        if (result.failure) failures.push(result.failure);
                    }
                    index += batch.length;
                }
            }
            return { urls: queue.slice(0, scan.maxPages), pending: queue.slice(scan.maxPages), failures };
        } finally {
            await browser.close();
        }
    }

    private async links(context: BrowserContext, url: string, origin: string, timeout: number) {
        const page = await context.newPage();
        try {
            const response = await page.goto(url, { waitUntil: 'load', timeout });
            if (response && !response.ok()) throw new Error(`HTTP ${response.status()}`);
            const type = response?.headers()['content-type'];
            if (new URL(page.url()).origin !== origin || (type && !/text\/html|application\/xhtml\+xml/i.test(type))) {
                return { links: [] };
            }
            if (this.options.readySelector) {
                await page.locator(this.options.readySelector).waitFor({ state: 'attached', timeout });
            }
            const links = await page.locator('a[href]').evaluateAll(elements =>
                elements.map(element => (element as HTMLAnchorElement).href));
            return { links };
        } catch (error) {
            return { links: [], failure: { url, message: error instanceof Error ? error.message : String(error) } };
        } finally {
            await page.close();
        }
    }

    private async sitemap(context: BrowserContext, start: URL, scan: ScanSettings,enqueue: (url: string) => void, full: () => boolean) {
        const page = await context.newPage();
        const files = new Set([pageUrl(scan.sitemapUrl, start.href).href]);
        let count = 0;
        for (const file of files) {
            if (full()) break;
            if (++count > 100) throw new Error('Sitemap index exceeds 100 files.');
            const response = await context.request.get(file, { timeout: scan.timeoutMs, maxRedirects: 0 });
            if (!response.ok()) throw new Error(`Sitemap ${file} returned HTTP ${response.status()}.`);
            const data = await page.evaluate(xml => {
                const doc = new DOMParser().parseFromString(xml, 'application/xml');
                const root = doc.documentElement.localName;
                if (!['sitemapindex', 'urlset'].includes(root) || doc.querySelector('parsererror')) {
                    throw new Error('Invalid sitemap XML.');
                }
                const values: string[] = [];
                for (const item of doc.documentElement.children) {
                    for (const child of item.children) {
                        if (child.localName === 'loc' && child.textContent?.trim()) values.push(child.textContent.trim());
                    }
                }
                return { root, values };
            }, await response.text());
            await response.dispose();
            for (const value of data.values) {
                const target = pageUrl(value, file);
                if (target.origin !== start.origin) continue;
                if (data.root === 'sitemapindex') files.add(target.href);
                else enqueue(target.href);
            }
        }
    }
}
