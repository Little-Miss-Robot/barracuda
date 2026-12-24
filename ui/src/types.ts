export type { Run } from '@/entities/Run';
export type { Project } from '@/entities/Project';
export type { ListedRun } from '@/entities/ListedRun';

export type RunStatus = 'queued' | 'running' | 'complete' | 'failed';

export type Capture = {
    url: string;
    urlId: string;
    resolution: Resolution;
    status: 'captured' | 'failed';
    message?: string;
};

export type RunActivity = {
    step: 'scraping' | 'capturing' | 'comparing';
    done?: number;
    total?: number;
};

export type ComparisonStatus = 'unchanged' | 'changed' | 'added' | 'removed' | 'error';

export type Resolution = {
    width: number;
    height: number;
};

export type PageComparison = {
    urlId: string;
    url: string;
    resolution?: Resolution;
    status: ComparisonStatus;
    score?: number;
    differentPixels?: number;
    message?: string;
};
