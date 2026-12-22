export function normalizePageUrl(value: string, baseUrl?: string, ignoreQuery = false): URL {
    const url = new URL(value, baseUrl);

    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        throw new Error('Invalid URL protocol.');
    }

    url.hash = '';

    if (ignoreQuery) {
        url.search = '';
    }

    return url;
}
