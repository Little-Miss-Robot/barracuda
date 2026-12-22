import type { BrowserContext, Page } from 'playwright';
import type { LinkExtractionResult } from '@/entities/Discovery';

export interface LinkRequest {
    context: BrowserContext;
    url: string;
    origin: string;
    timeout: number;
    readySelector?: string;
}

export class LinkExtractor {
    /**
     * Extracts links from the given page request.
     * @param request
     * @returns {Promise<LinkExtractionResult>}
     */
    public async extract(request: LinkRequest): Promise<LinkExtractionResult> {
        const { context, url } = request;

        const page = await context.newPage();

        try {
            const links = await this.readLinks(page, request);

            return { links };
        } catch (error) {
            if (page.isClosed() || context.browser()?.isConnected() === false) {
                throw error;
            }

            return {
                links: [],
                failure: {
                    url,
                    message: error instanceof Error ? error.message : String(error),
                },
            };
        } finally {
            await page.close().catch(error => {
                console.warn('Could not close crawl page', error);
            });
        }
    }

    private async readLinks(page: Page, { url, origin, timeout, readySelector }: LinkRequest): Promise<string[]> {
        // Navigate to the URL and wait for the page to load.
        const response = await page.goto(url, { waitUntil: 'load', timeout });

        // If status is not OK, throw an error.
        if (response && !response.ok()) {
            throw new Error(`HTTP ${response.status()}`);
        }

        // If the page's origin does not match the expected origin, skip link extraction.
        if (new URL(page.url()).origin !== origin) {
            return [];
        }

        const type = response?.headers()['content-type']
            ?.split(';')[0]
            .trim()
            .toLowerCase();

        const allowedContentTypes = [
            'text/html',
            'application/xhtml+xml',
        ];

        if (type && !allowedContentTypes.includes(type)) {
            return [];
        }

        // Wait for the ready selector if specified before extracting links.
        if (readySelector) {
            await page.locator(readySelector).waitFor({ state: 'attached', timeout });
        }

        // Extract all anchor elements with href attributes.
        return page.locator('a[href]').evaluateAll(elements => {
            return elements.flatMap(element => element instanceof HTMLAnchorElement ? [element.href] : []);
        });
    }
}
