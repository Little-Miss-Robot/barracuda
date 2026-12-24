import type { PageCrawler } from '@/core/crawling/PageCrawler';
import type { SitemapCrawler } from '@/core/crawling/SitemapCrawler';
import type { CrawlResult, DiscoveryRequest } from '@/entities/Discovery';
import { mergeUrls } from '@/utils/projects';
import { normalizePageUrl } from '@/utils/url';

export class UrlDiscoveryService {
    private pages: PageCrawler;
    private sitemaps: SitemapCrawler;

    constructor(pages: PageCrawler ,sitemaps: SitemapCrawler) {
        this.pages = pages;
        this.sitemaps = sitemaps;
    }

    /**
     * Select pages for a run. Explicit lists bypass crawling and extra URLs.
     * @param request
     * @returns {Promise<CrawlResult>}
     */
    public async discover(request: DiscoveryRequest): Promise<CrawlResult> {
        const { startUrl, scan, extraUrls, baselineUrls } = request;

        const normalize = (value: string) => normalizePageUrl(value, startUrl, scan.ignoreQuery).href;

        let result: CrawlResult;

        switch (scan.mode) {
            case 'baseline':
                if (!baselineUrls?.length) throw new Error('Approve a baseline before reusing its URLs.');

                return {
                    urls: [...baselineUrls],
                    failures: [],
                    pending: [],
                };
            case 'custom':
                return {
                    urls: [...new Set(scan.customUrls.map(normalize))],
                    failures: [],
                    pending: [],
                };
            case 'crawl':
                result = await this.pages.crawl(request);

                break;
            case 'sitemap':
                result = await this.sitemaps.crawl(request);

                break;
            default: {
                throw new Error(`Unknown discovery mode: ${scan.mode}`);
            }
        }

        const urls = mergeUrls(result.urls, extraUrls.map(normalize));
        const selected = new Set(urls);

        return {
            urls,
            failures: result.failures,
            pending: result.pending.filter(url => !selected.has(url)),
        };
    }
}
