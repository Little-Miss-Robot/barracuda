import { matchesGlob } from 'node:path';
import type { ScanSettings } from '@/entities/Scan';
import { ProjectError } from '@/errors/ProjectError';

export function defaults(concurrency: number): ScanSettings {
    return {
        mode: 'crawl',
        maxPages: 100,
        concurrency,
        customUrls: [],
        sitemapUrl: '/sitemap.xml',
        include: [],
        exclude: [],
        ignoreQuery: false,
        fullPage: true,
        timeoutMs: 30000,
        delayMs: 0,
    };
}

function invalid(message: string): never {
    throw new ProjectError(message, 400);
}

export function pageUrl(value: string, base: string, ignoreQuery = false) {
    const url = new URL(value, base);
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Invalid URL protocol.');
    url.hash = '';
    if (ignoreQuery) url.search = '';
    return url;
}

export function readScan(input: unknown, base: string, current: ScanSettings): ScanSettings {
    if (input === undefined) return current;
    if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('Invalid scan settings.');
    for (const key of Object.keys(input)) {
        if (!Object.hasOwn(current, key)) invalid(`Unknown scan setting: ${key}`);
    }

    const scan = { ...current, ...input };
    if (!['crawl', 'custom', 'sitemap', 'baseline'].includes(scan.mode)) invalid('Invalid discovery mode.');
    for (const [key, min, max] of [
        ['maxPages', 1, 10000],
        ['concurrency', 1, 16],
        ['timeoutMs', 1, 300000],
        ['delayMs', 0, 60000],
    ] as const) {
        if (!Number.isInteger(scan[key]) || scan[key] < min || scan[key] > max) {
            invalid(`${key} must be an integer between ${min} and ${max}.`);
        }
    }
    if (typeof scan.ignoreQuery !== 'boolean' || typeof scan.fullPage !== 'boolean') invalid('Invalid scan options.');
    for (const key of ['include', 'exclude', 'customUrls'] as const) {
        const list = scan[key];
        if (!Array.isArray(list) || list.some(item => typeof item !== 'string')) invalid(`Invalid ${key} list.`);
        scan[key] = [...new Set(list.map(item => item.trim()).filter(Boolean))];
    }
    if (scan.mode === 'custom' && !scan.customUrls.length) invalid('Enter at least one custom URL.');
    function validate(value: string) {
        if (typeof value !== 'string' || !/^(?:\/(?!\/)|https?:\/\/)/i.test(value)) {
            invalid('Use paths starting with / or full HTTP(S) URLs.');
        }
        try {
            return pageUrl(value, base);
        } catch {
            invalid('Invalid page or sitemap URL.');
        }
    }
    scan.customUrls.forEach(validate);
    if (validate(scan.sitemapUrl).origin !== new URL(base).origin) invalid('Use a sitemap on the project origin.');
    return scan;
}

export function matchesPage(url: URL, scan: ScanSettings) {
    const matches = (pattern: string) => matchesGlob(url.pathname, pattern);
    return !scan.exclude.some(matches) && (!scan.include.length || scan.include.some(matches));
}
