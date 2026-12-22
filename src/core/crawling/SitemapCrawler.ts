import { request, type APIRequestContext } from 'playwright';
import { CrawlQueue } from '@/core/crawling/CrawlQueue';
import type { CrawlRequest, CrawlResult } from '@/entities/Discovery';
import { parseSitemap, type SitemapDocument } from '@/utils/sitemap';
import { normalizePageUrl } from '@/utils/url';
import { withResource } from '@/utils/withResource';

const maxDocuments = 100;

export class SitemapCrawler {
    public async crawl({ startUrl, scan, onProgress }: CrawlRequest): Promise<CrawlResult> {
        const queue = new CrawlQueue(startUrl, scan);
        const initial = normalizePageUrl(scan.sitemapUrl, queue.start.href);
        if (initial.origin !== queue.start.origin) throw new Error('Use a sitemap on the project origin.');

        const client = await request.newContext({ timeout: scan.timeoutMs });
        return withResource(
            () => this.traverse(client, queue, initial, onProgress),
            () => client.dispose(),
        );
    }

    private async traverse(
        client: APIRequestContext,
        queue: CrawlQueue,
        initial: URL,
        onProgress: CrawlRequest['onProgress'],
    ): Promise<CrawlResult> {
        // Set iteration visits appended indexes in discovery order and skips cycles.
        const documents = new Set([initial.href]);
        let count = 0;
        for (const file of documents) {
            if (queue.isFull) break;
            if (++count > maxDocuments) throw new Error(`Sitemap index exceeds ${maxDocuments} files.`);

            const { root, locations } = await this.readDocument(client, file);
            for (const value of locations) {
                const target = normalizePageUrl(value, file);
                if (target.origin !== initial.origin) continue;
                if (root === 'sitemapindex') documents.add(target.href);
                else queue.add(target.href);
            }
            onProgress?.(count, documents.size);
        }
        return queue.result();
    }

    private async readDocument(client: APIRequestContext, file: string): Promise<SitemapDocument> {
        const response = await client.get(file, { maxRedirects: 0 });
        try {
            if (!response.ok()) throw new Error(`Sitemap ${file} returned HTTP ${response.status()}.`);
            return parseSitemap(await response.text());
        } finally {
            await response.dispose().catch(error => console.warn('Could not release sitemap response', error));
        }
    }
}
