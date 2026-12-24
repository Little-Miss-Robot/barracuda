import { Filesystem, Logger } from '@littlemissrobot/highfive';
import { chromium, type Page } from 'playwright';
import { screenshotPath } from '@/utils/screenshots';
import UrlIdGenerator from '@/core/UrlIdGenerator';
import { Capture } from '@/entities/Capture';
import type { ScanSettings } from '@/entities/Scan';
import { defaults } from '@/utils/scan';
import { Resolution } from '@/entities/Resolution';

export default class Screenshotter {

    private urlIdGenerator: UrlIdGenerator;
    private filesystem: Filesystem;
    private logger: Logger;

    constructor(
        urlIdGenerator: UrlIdGenerator,
        filesystem: Filesystem,
        logger: Logger,
    ) {
        this.urlIdGenerator = urlIdGenerator;
        this.filesystem = filesystem;
        this.logger = logger;
    }

    public async start(
        urls: string[],
        runId: string,
        resolutions: Resolution[],
        screenshotScript = '',
        onCapture?: (capture: Capture) => Promise<void>,
        scan: ScanSettings = defaults(4),
        urlIds = urls.map(url => this.urlIdGenerator.generate(url)),
    ) {
        this.logger.info('Starting headless browser for screenshotting');

        const browser = await chromium.launch({ headless: true });

        try {
            for (const resolution of resolutions) {
                const context = await browser.newContext({
                    viewport: { width: resolution.width, height: resolution.height },
                    deviceScaleFactor: 1,
                });

                try {
                    let next = 0;
                    let writes = Promise.resolve();
                    
                    const worker = async () => {
                        while (next < urls.length) {
                            const index = next++;
                            const url = urls[index];
                            const urlId = urlIds[index];
                            const page = await context.newPage();
                            
                            let capture: Capture;

                            try {
                                // Go to the URL and wait for the page to load
                                await page.goto(url, {
                                    waitUntil: 'load',
                                    timeout: scan.timeoutMs,
                                });

                                // Wait for all fonts to be loaded before taking the screenshot
                                await page.evaluate(() => document.fonts.ready);

                                // If fullPage is requested, wait for the page to settle before taking the screenshot
                                if (scan.fullPage) {
                                    await this.settle(page);
                                }

                                // Inject the screenshot script into the page
                                await this.inject(page, screenshotScript);

                                // Wait for the specified delay before taking the screenshot, if any
                                if (scan.delayMs) {
                                    await page.waitForTimeout(scan.delayMs);
                                }

                                const path = screenshotPath(runId, urlId, resolution);

                                // Take the screenshot
                                const screenshot = await page.screenshot({
                                    fullPage: scan.fullPage,
                                    animations: 'disabled',
                                });

                                // Write the screenshot to the filesystem
                                await this.filesystem.write(path, screenshot);

                                capture = {
                                    url,
                                    urlId,
                                    resolution,
                                    status: 'captured',
                                };

                                this.logger.info(`Saved ${url} at ${resolution.width}x${resolution.height} → ${path}`);

                            } catch (error) {

                                this.logger.error(`Failed to capture ${url}`);

                                capture = {
                                    url,
                                    urlId,
                                    resolution,
                                    status: 'failed',
                                    message: error instanceof Error ? error.message : String(error),
                                };

                            } finally {

                                await page.close();
                            }

                            // Serialize updates to the shared run record, even when pages finish together.
                            writes = writes.then(async () => onCapture?.(capture));
                            await writes;
                        }
                    };

                    const workers = Array.from({ length: Math.min(scan.concurrency, urls.length) }, worker);
                    
                    const results = await Promise.allSettled(workers);
                    
                    for (const result of results) {
                        if (result.status === 'rejected') throw result.reason;
                    }
                } finally {
                    await context.close();
                }
            }
        } finally {
            await browser.close();
        }
    }

    private async inject(page: Page, screenshotScript: string): Promise<void> {
        const source = screenshotScript.trim();

        if (!source) {
            return;
        }

        await page.evaluate(`(async () => {\n${source}\n})()`);
    }

    private async settle(page: Page): Promise<void> {
        await page.evaluate(`
        (async () => {
            const wait = (durationMs) => new Promise((resolve) => {
                setTimeout(resolve, durationMs);
            });

            const step = window.innerHeight;
            let y = 0;

            const height = document.documentElement.scrollHeight;
            while (y < height) {
                window.scrollTo(0, y);
                y += step;
                await wait(100);
            }

            window.scrollTo(0, 0);

            await Promise.all(
                Array.from(document.images).map(async (image) => {
                    image.loading = 'eager';

                    if (image.complete && image.naturalWidth > 0) {
                        return;
                    }

                    try {
                        await image.decode();
                    } catch {
                        // A broken image should not abort the screenshot.
                    }
                })
            );
        })()
    `);
    }
}