import { isActive } from '@/ui/format';
import type { Capture, ListedRun, Project, Resolution } from '@/ui/types';

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
    }
}

export function listRuns(): Promise<ListedRun[]> {
    return request<ListedRun[]>('/api/runs');
}

export function getRun(runId: string): Promise<ListedRun> {
    return request<ListedRun>(`/api/runs/${encodeURIComponent(runId)}`);
}

export function createRun(url: string): Promise<ListedRun> {
    return request<ListedRun>('/api/runs', {
        method: 'POST',
        body: JSON.stringify({ url }),
    });
}

export function listProjects(): Promise<Project[]> {
    return request<Project[]>('/api/projects');
}

export function getProject(urlId: string): Promise<Project> {
    return request<Project>(`/api/projects/${encodeURIComponent(urlId)}`);
}

export function createProject(input: {
    url: string;
    scan?: Partial<Project['scan']>;
    name?: string;
    resolutions?: Resolution[];
    extraUrls?: string[];
    screenshotScript?: string;
}): Promise<Project> {
    return request<Project>('/api/projects', {
        method: 'POST',
        body: JSON.stringify(input),
    });
}

export function updateProject(urlId: string, input: {
    scan: Project['scan'];
    name: string;
    resolutions: Resolution[];
    extraUrls: string[];
    screenshotScript: string;
}): Promise<Project> {
    return request<Project>(`/api/projects/${encodeURIComponent(urlId)}`, {
        method: 'PATCH',
        body: JSON.stringify(input),
    });
}

export function deleteProject(urlId: string): Promise<void> {
    return request<void>(`/api/projects/${encodeURIComponent(urlId)}`, {
        method: 'DELETE',
    });
}

export function subscribeToRun(
    runId: string,
    onRun: (listed: ListedRun) => void,
    onScreenshot?: (capture: Capture) => void,
): () => void {
    const source = new EventSource(`/api/runs/${encodeURIComponent(runId)}/events`);
    let closed = false;

    const stop = () => {
        closed = true;
        source.close();
    };

    source.addEventListener('run', (event) => {
        const listed = JSON.parse((event as MessageEvent<string>).data) as ListedRun;
        onRun(listed);

        if (!isActive(listed.run.status)) {
            stop();
        }
    });

    source.addEventListener('screenshot', (event) => {
        onScreenshot?.(JSON.parse((event as MessageEvent<string>).data) as Capture);
    });

    source.onerror = () => {
        if (closed || source.readyState === EventSource.CLOSED) {
            return;
        }
    };

    return stop;
}

export function deleteRun(runId: string): Promise<void> {
    return request<void>(`/api/runs/${encodeURIComponent(runId)}`, {
        method: 'DELETE',
    });
}

export function approveRun(runId: string): Promise<ListedRun> {
    return request<ListedRun>(`/api/runs/${encodeURIComponent(runId)}/approve`, {
        method: 'POST',
    });
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const response = await fetch(path, {
        ...init,
        headers: {
            ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
            ...init?.headers,
        },
    });

    const body: unknown = await response.json().catch(() => null);
    const error = readError(body);

    if (!response.ok) {
        throw new ApiError(error ?? 'The request could not be completed.', response.status);
    }

    return body as T;
}

export function messageFrom(reason: unknown): string {
    if (reason instanceof ApiError || reason instanceof Error) {
        return reason.message;
    }

    return 'The request could not be completed.';
}

function readError(body: unknown): string | undefined {
    if (body && typeof body === 'object' && 'error' in body && typeof body.error === 'string') {
        return body.error;
    }

    return undefined;
}
