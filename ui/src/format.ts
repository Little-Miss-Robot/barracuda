import type { ComparisonStatus, PageComparison, Resolution, Run, RunStatus } from '@/ui/types';

const statusLabel: Record<RunStatus | ComparisonStatus | 'approved', string> = {
    queued: 'Queued',
    running: 'Running',
    complete: 'Complete',
    failed: 'Failed',
    cancelled: 'Cancelled',
    unchanged: 'Unchanged',
    changed: 'Changed',
    added: 'New page',
    removed: 'Removed',
    error: 'Could not compare',
    approved: 'Approved baseline',
};

const comparisonRank: Record<ComparisonStatus, number> = {
    changed: 0,
    added: 1,
    removed: 2,
    error: 3,
    unchanged: 4,
};

// Older run records can contain just the project or page ID.
export function parsePageUrl(value: string): URL | undefined {
    try {
        const url = new URL(value);
        if (url.protocol === 'http:' || url.protocol === 'https:') return url;
    } catch {
        return undefined;
    }
}

export function runHost(run: Run): string {
    return parsePageUrl(run.url)?.host ?? run.urlId;
}

export function formatResolution(resolution: Resolution): string {
    return `${resolution.width}×${resolution.height}`;
}

export function label(status: RunStatus | ComparisonStatus | 'approved'): string {
    return statusLabel[status];
}

export function isActive(status: RunStatus): boolean {
    return status === 'queued' || status === 'running';
}

export function activityLabel(run: Run): string | null {
    if (!isActive(run.status) || !run.activity) {
        return null;
    }

    if (run.activity.step === 'scraping') {
        return 'Discovering pages';
    }

    if (run.activity.step === 'comparing') {
        return 'Comparing screenshots';
    }

    const done = run.activity.done ?? run.captures?.length ?? 0;
    const total = run.activity.total ?? 0;

    return total > 0 ? `Capturing ${done} of ${total}` : 'Capturing screenshots';
}

export function formatTime(value: string): string {
    if (!value) {
        return '—';
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return value;
    }

    return new Intl.DateTimeFormat('en', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(date);
}

export function changeCount(run: Run): number | null {
    if (run.status !== 'complete' || run.baselineRunId === undefined) {
        return null;
    }

    return run.comparisons.filter((comparison) => comparison.status !== 'unchanged').length;
}

export function formatChangeCount(count: number): string {
    return count === 1 ? '1 change' : `${count} changes`;
}

export function sortComparisons(comparisons: PageComparison[]): PageComparison[] {
    return [...comparisons].sort((left, right) => {
        const byStatus = comparisonRank[left.status] - comparisonRank[right.status];

        if (byStatus !== 0) {
            return byStatus;
        }

        const byUrl = left.url.localeCompare(right.url);

        if (byUrl !== 0) {
            return byUrl;
        }

        return (left.resolution?.width ?? 0) - (right.resolution?.width ?? 0)
            || (left.resolution?.height ?? 0) - (right.resolution?.height ?? 0);
    });
}

export function comparisonSummary(comparisons: PageComparison[]): string {
    const counts = new Map<string, number>();

    for (const comparison of comparisons) {
        counts.set(comparison.status, (counts.get(comparison.status) ?? 0) + 1);
    }

    return [...counts.entries()]
        .map(([status, count]) => `${count} ${label(status as ComparisonStatus).toLowerCase()}`)
        .join(', ') + '.';
}

export function progressOf(run: Run) {
    const { step, done = 0, total = 0 } = run.activity ?? {};
    const fraction = total ? done / total : 0;
    if (step === 'comparing') return Math.min(99, Math.floor(80 + 20 * fraction));
    if (step === 'capturing') return Math.floor(20 + 60 * fraction);
    return Math.floor(19 * fraction);
}

export function imagePath(
    runId: string,
    urlId: string,
    kind: 'images' | 'diffs',
    resolution?: Resolution,
    thumbnail = false,
): string {
    const path = `/runs/${encodeURIComponent(runId)}/${kind}/${encodeURIComponent(urlId)}`;

    if (!resolution) {
        return thumbnail ? path + '?thumbnail=1' : path;
    }

    const params = new URLSearchParams({
        width: String(resolution.width),
        height: String(resolution.height),
    });

    if (thumbnail) params.set('thumbnail', '1');
    return `${path}?${params}`;
}
