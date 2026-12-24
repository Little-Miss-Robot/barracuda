import { changeCount, formatChangeCount, isActive } from '@/ui/format';
import type { ListedRun, Project, Run } from '@/ui/types';

export const statuses = {
    review: { label: 'To review', color: 'orange' },
    failed: { label: 'Failed', color: 'red' },
    ready: { label: 'Up to date', color: 'teal' },
    active: { label: 'Scanning', color: 'blue' },
    new: { label: 'Not scanned', color: 'gray' },
    cancelled: { label: 'Cancelled', color: 'gray' },
};

export function hasErrors(run: Run) {
    return (
        run.status === 'failed' ||
        !!run.failures?.length ||
        run.captures?.some((item) => item.status === 'failed') ||
        run.comparisons.some((item) => item.status === 'error')
    );
}

export function projectStatus(latest?: ListedRun): keyof typeof statuses {
    if (!latest) {
        return 'new';
    }

    const { run, approved } = latest;

    if (isActive(run.status)) {
        return 'active';
    }

    if (run.status === 'cancelled') {
        return 'cancelled';
    }

    if (hasErrors(run)) {
        return 'failed';
    }

    if (approved || changeCount(run) === 0) {
        return 'ready';
    }

    return 'review';
}

export function projectRows(projects: Project[], runs: ListedRun[]) {
    const byProject = new Map<string, ListedRun>();
    // The runs API returns the newest run first.
    for (const item of runs) {
        if (!byProject.has(item.run.urlId)) {
            byProject.set(item.run.urlId, item);
        }
    }

    return projects.map((project) => {
        const latest = byProject.get(project.urlId);
        const status = projectStatus(latest);
        let label = statuses[status].label;

        if (latest && status === 'review') {
            const count = changeCount(latest.run);
            label = count === null ? 'Needs baseline' : formatChangeCount(count);
        }

        if (latest && status === 'failed' && latest.run.status === 'complete') {
            label = 'Scan issues';
        }

        return { project, latest, status, label };
    });
}

export type ProjectRow = ReturnType<typeof projectRows>[number];

export function newestFirst(a: ProjectRow, b: ProjectRow) {
    return (b.latest?.run.createdAt ?? '').localeCompare(a.latest?.run.createdAt ?? '');
}
