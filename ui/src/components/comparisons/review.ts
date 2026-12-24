import { formatResolution, sortComparisons } from '@/ui/format';
import type { Run, PageComparison } from '@/ui/types';

export function sizeOf(item: PageComparison) {
    return item.resolution ? formatResolution(item.resolution) : 'default';
}

export function reviewPath(run: Run, item: PageComparison) {
    return `/runs/${run.id}/comparisons/${encodeURIComponent(item.urlId)}/${sizeOf(item).replace('×', 'x')}`;
}

export function threshold(params: URLSearchParams) {
    return Math.max(0, Math.min(100, Number(params.get('min')) || 0));
}

export function reviewList(run: Run, params: URLSearchParams) {
    const min = threshold(params);
    const query = params.get('q')?.toLowerCase().trim() ?? '';
    const status = params.get('status');
    const size = params.get('size');
    const filtered = run.comparisons.filter(item =>
        (!status || item.status === status)
        && (!size || sizeOf(item) === size)
        && item.url.toLowerCase().includes(query)
        && (item.score === undefined || item.score >= min));
    switch (params.get('sort')) {
        case 'url': return filtered.sort((a, b) => a.url.localeCompare(b.url));
        case 'status': return sortComparisons(filtered);
        default: return filtered.sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.url.localeCompare(b.url));
    }
}
