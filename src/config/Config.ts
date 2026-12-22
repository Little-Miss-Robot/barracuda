import { resolve } from 'node:path';
import type { ScanSettings } from '@/entities/Scan';

export type ConfigOptions = {
    apiPort?: string;
    uiPort?: string;
    storage?: string;
    concurrency?: string;
};

export class Config {
    public static readonly MAX_CONCURRENCY = 16;

    public readonly apiPort: number;
    public readonly uiPort: number;
    public readonly storage: string;
    public readonly concurrency: number;

    constructor(options: ConfigOptions) {
        this.apiPort = this.integer('BARRACUDA_API_PORT', options.apiPort, 4310, 65535);
        this.uiPort = this.integer('BARRACUDA_UI_PORT', options.uiPort, 4311, 65535);
        this.concurrency = this.integer('BARRACUDA_CONCURRENCY', options.concurrency, 4, Config.MAX_CONCURRENCY);

        this.storage = resolve(options.storage || 'storage');

        if (this.apiPort === this.uiPort) {
            throw new Error('Choose different API and UI ports.');
        }
    }

    public get defaultScanSettings(): ScanSettings {
        return {
            mode: 'crawl',
            maxPages: 100,
            concurrency: this.concurrency,
            customUrls: [],
            sitemapUrl: '/sitemap.xml',
            include: [],
            exclude: [],
            ignoreQuery: false,
            fullPage: true,
            timeoutMs: 30_000,
            delayMs: 0,
        };
    }

    private integer(key: string, value: string | undefined, fallback: number, max: number): number {
        const number = Number(value ?? fallback);

        if (!Number.isInteger(number) || number < 1 || number > max) {
            throw new Error(`${key} must be an integer between 1 and ${max}.`);
        }

        return number;
    }
}
