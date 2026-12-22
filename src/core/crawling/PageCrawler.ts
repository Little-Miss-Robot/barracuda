import type { BrowserContext } from 'playwright';
import type { BrowserManager } from '@/core/BrowserManager';
import { CrawlQueue } from '@/core/crawling/CrawlQueue';
import type { LinkExtractor } from '@/core/crawling/LinkExtractor';
import type { CrawlFailure, CrawlRequest, CrawlResult } from '@/entities/Discovery';

export class PageCrawler {
    private browserManager: BrowserManager;
    private extractor: LinkExtractor;

    constructor(browserManager: BrowserManager, extractor: LinkExtractor) {
        this.browserManager = browserManager;
        this.extractor = extractor;
    }

    /**
     * Crawls the given request starting from the seed URL and follows discovered links.
     * @param request
     * @returns {Promise<CrawlResult>}
     */
    public async crawl(request: CrawlRequest): Promise<CrawlResult> {
        const queue = new CrawlQueue(request.startUrl, request.scan);

        return this.browserManager.withBrowser(browser => this.browserManager.withContext(
            browser,
            { serviceWorkers: 'block' },
            context => this.traverse(context, queue, request),
        ));
    }

    private async traverse(context: BrowserContext, queue: CrawlQueue, request: CrawlRequest): Promise<CrawlResult> {
        const { scan, readySelector, onProgress } = request;

        const failures: CrawlFailure[] = [];

        const extract = (url: string) => this.extractor.extract({
            url,
            context,
            readySelector,
            origin: queue.start.origin,
            timeout: scan.timeoutMs,
        });

        // Block unnecessary resource types to optimize crawling performance.
        await context.route('**/*', route => ['image', 'media', 'font'].includes(route.request().resourceType()) ? route.abort() : route.continue());

        // A filtered seed can supply links without consuming a selected page.
        if (!queue.add(queue.start.href)) {
            const seed = await extract(queue.start.href);

            queue.addAll(seed.links);

            if (seed.failure) failures.push(seed.failure);
        }

        // While there are still URLs to crawl in the queue.
        while (queue.completed < queue.total) {
            const batch = queue.nextBatch();
            const results = await Promise.all(batch.map(extract));

            // Merge in queue order, regardless of which request finished first.
            for (const result of results) {
                queue.addAll(result.links);

                if (result.failure) {
                    failures.push(result.failure);
                }
            }

            queue.completeBatch(batch.length);
            onProgress?.(queue.completed, queue.total);
        }

        return queue.result(failures);
    }
}
