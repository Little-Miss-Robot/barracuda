import { chromium, type Browser, type BrowserContext, type BrowserContextOptions } from 'playwright';
import { withResource } from '@/utils/withResource';

export class BrowserManager {
    public async withBrowser<T>(operation: (browser: Browser) => Promise<T>): Promise<T> {
        const browser = await chromium.launch({ headless: true });

        return withResource(() => operation(browser), () => browser.close());
    }

    public async withContext<T>(
        browser: Browser,
        options: BrowserContextOptions,
        operation: (context: BrowserContext) => Promise<T>,
    ): Promise<T> {
        const context = await browser.newContext(options);

        return withResource(() => operation(context), () => context.close());
    }
}
