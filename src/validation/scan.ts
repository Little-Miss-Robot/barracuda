import { z } from 'zod';
import { Config } from '@/config/Config';
import type { ScanSettings } from '@/entities/Scan';

const URL_FORMAT_ERROR = 'Use paths starting with / or full HTTP(S) URLs.';

const discoveryModeSchema = z.enum([
    'crawl',
    'custom',
    'sitemap',
    'baseline',
], {
    error: 'Invalid discovery mode.',
});

const booleanOptionSchema = z.boolean({
    error: 'Invalid scan options.',
});

export const crawlSettingsSchema = z.object({
    maxPages: boundedInteger('maxPages', 1, 10_000),
    concurrency: boundedInteger('concurrency', 1, Config.MAX_CONCURRENCY),
    timeoutMs: boundedInteger('timeoutMs', 1, 300_000),
});

// Zod records drop __proto__ before the strict settings schema can reject it.
export const scanPatchSchema = z.unknown()
    .refine(
        input => input === null || input === undefined || !Object.hasOwn(input, '__proto__'),
        'Unknown scan setting: __proto__',
    )
    .pipe(z.record(z.string(), z.unknown(), { error: 'Invalid scan settings.' }));

const scanFields = {
    ...crawlSettingsSchema.shape,
    mode: discoveryModeSchema,
    delayMs: boundedInteger('delayMs', 0, 60_000),
    ignoreQuery: booleanOptionSchema,
    fullPage: booleanOptionSchema,
    include: stringList('include'),
    exclude: stringList('exclude'),
};

const customUrlsSchema = stringList('customUrls');

export function resolveScanSettings(input: unknown, baseUrl: string, current: ScanSettings): ScanSettings {
    if (input === undefined) {
        return current;
    }

    const patch = scanPatchSchema.parse(input);
    return createScanSettingsSchema(baseUrl).parse({ ...current, ...patch });
}

export function validateCrawlSettings(scan: ScanSettings): void {
    crawlSettingsSchema.parse(scan);
}

export function createScanSettingsSchema(baseUrl: string) {
    const pageUrlSchema = createPageUrlSchema(baseUrl);

    return z.strictObject({
        ...scanFields,
        customUrls: customUrlsSchema.pipe(z.array(pageUrlSchema)),
        sitemapUrl: createSitemapUrlSchema(baseUrl, pageUrlSchema),
    }, {
        error: issue => issue.code === 'unrecognized_keys'
            ? `Unknown scan setting: ${issue.keys[0]}`
            : 'Invalid scan settings.',
    }).refine(
        scan => scan.mode !== 'custom' || scan.customUrls.length > 0,
        {
            path: ['customUrls'],
            error: 'Enter at least one custom URL.',
        },
    );
}

function createPageUrlSchema(baseUrl: string) {
    return z.string({ error: URL_FORMAT_ERROR })
        .regex(/^(?:\/(?!\/)|https?:\/\/[^/?#])/i, URL_FORMAT_ERROR)
        // URL parsing treats backslashes like slashes and strips embedded tabs and newlines.
        .refine(value => !/^[^?#]*[\\\t\r\n]/.test(value), URL_FORMAT_ERROR)
        .refine(
            value => {
                const url = URL.parse(value, baseUrl);
                return url?.protocol === 'http:' || url?.protocol === 'https:';
            },
            { error: 'Invalid page or sitemap URL.' },
        );
}

function createSitemapUrlSchema(baseUrl: string, pageUrlSchema: z.ZodString) {
    const origin = URL.parse(baseUrl)?.origin;

    return pageUrlSchema.refine(
        value => URL.parse(value, baseUrl)?.origin === origin,
        { error: 'Use a sitemap on the project origin.' },
    );
}

function boundedInteger(name: string, min: number, max: number) {
    const error = `${name} must be an integer between ${min} and ${max}.`;

    return z.int({ error })
        .min(min, { error })
        .max(max, { error });
}

function stringList(name: string) {
    const error = `Invalid ${name} list.`;

    return z.array(z.string({ error }).trim(), { error })
        .transform(values => [...new Set(values.filter(Boolean))]);
}
