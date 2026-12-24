import type { Filesystem, Logger } from '@littlemissrobot/highfive';
import type { BrowserContext, Page } from 'playwright';
import type { BrowserManager } from '@/core/BrowserManager';
import type { Capture } from '@/entities/Capture';
import type { Resolution } from '@/entities/Resolution';
import type { ScanSettings } from '@/entities/Scan';
import type { Run } from '@/entities/Run';
import type { Shot } from '@/entities/Shot';
import { screenshotPath } from '@/utils/screenshots';

export interface ScreenshotRequest {
    urls: string[];
    urlIds: string[];
    runId: string;
    resolutions: Resolution[];
    screenshotScript: string;
    scan: ScanSettings;
    retry?: Run;
    onCapture: (capture: Capture) => Promise<void>;
}

export default class Screenshotter {
    constructor(
        private readonly browsers: BrowserManager,
        private readonly filesystem: Filesystem,
        private readonly logger: Logger,
    ) {}

    public async start(request: ScreenshotRequest): Promise<void> {
        this.logger.info('Starting headless browser for screenshotting');
        const reuse = request.retry ? this.reuseCaptures(request.retry, request.runId) : undefined;
        await this.browsers.withBrowser(async browser => {
            for (const resolution of request.resolutions) {
                await this.browsers.withContext(
                    browser,
                    { viewport: resolution, deviceScaleFactor: 1 },
                    context => this.captureResolution(context, resolution, request, reuse),
                );
            }
        });
    }

    private reuseCaptures(source: Run, target: string) {
        const failed = new Set(source.failures.map(item => item.url));
        const successful = source.captures?.filter(item => item.status === 'captured' && !failed.has(item.url));
        const available = new Set(successful?.map(item => screenshotPath(source.id, item.urlId, item.resolution)));

        return async (urlId: string, resolution: Resolution) => {
            const path = screenshotPath(source.id, urlId, resolution);

            if (!available.has(path) || !await this.filesystem.exists(path)) {
                return false;
            }

            await this.filesystem.write(screenshotPath(target, urlId, resolution), await this.filesystem.read(path));

            return true;
        };
    }

    private async captureResolution(
        context: BrowserContext,
        resolution: Resolution,
        request: ScreenshotRequest,
        reuse?: (urlId: string, resolution: Resolution) => Promise<boolean>,
    ): Promise<void> {
        const { urls, urlIds, scan, onCapture } = request;
        let next = 0;
        let writes = Promise.resolve();

        const worker = async () => {
            while (next < urls.length) {
                const index = next++;
                const shot = { url: urls[index], urlId: urlIds[index], resolution };
                const capture: Capture = await reuse?.(shot.urlId, resolution)
                    ? { ...shot, status: 'captured' }
                    : await this.capture(context, shot, request);
                // Serialize updates to the shared run record as workers finish.
                writes = writes.then(() => onCapture(capture));
                await writes;
            }
        };

        const workers = Array.from({ length: Math.min(scan.concurrency, urls.length) }, worker);
        const results = await Promise.allSettled(workers);
        for (const result of results) {
            if (result.status === 'rejected') throw result.reason;
        }
    }

    private async capture(context: BrowserContext, shot: Shot, request: ScreenshotRequest): Promise<Capture> {
        const { url, urlId, resolution } = shot;
        const { scan, screenshotScript, runId } = request;

        const page = await context.newPage();
        try {
            const response = await page.goto(url, { waitUntil: 'load', timeout: scan.timeoutMs });
            if (response && !response.ok()) throw new Error(`HTTP ${response.status()}`);

            await page.evaluate(() => document.fonts.ready);
            if (scan.fullPage) await this.settle(page);
            await this.inject(page, screenshotScript);
            if (scan.delayMs) await page.waitForTimeout(scan.delayMs);

            const path = screenshotPath(runId, urlId, resolution);
            const screenshot = await page.screenshot({ fullPage: scan.fullPage, animations: 'disabled' });
            await this.filesystem.write(path, screenshot);
            this.logger.info(`Saved ${url} at ${resolution.width}x${resolution.height} → ${path}`);
            return { ...shot, status: 'captured' };
        } catch (error) {
            this.logger.error(`Failed to capture ${url}`);
            return { ...shot, status: 'failed', message: error instanceof Error ? error.message : String(error) };
        } finally {
            await page.close().catch(error => {
                console.warn('Could not close screenshot page', error);
            });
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