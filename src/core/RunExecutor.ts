import type { ProjectRepository } from '@/core/ProjectRepository';
import type { RunComparer } from '@/core/RunComparer';
import type { RunEvents } from '@/core/RunEvents';
import type { RunRepository } from '@/core/RunRepository';
import type Screenshotter from '@/core/Screenshotter';
import type UrlIdGenerator from '@/core/UrlIdGenerator';
import type { CrawlResult } from '@/entities/Discovery';
import type { PageComparison } from '@/entities/PageComparison';
import type { Project } from '@/entities/Project';
import type { Run } from '@/entities/Run';
import type { RunActivity } from '@/entities/RunActivity';
import { RunError } from '@/errors/RunError';
import type { RunJob } from '@/jobs/RunJob';
import type { UrlDiscoveryService } from '@/services/UrlDiscoveryService';
import { resolutionsOf } from '@/utils/projects';

export class RunExecutor {
    constructor(
        private readonly runs: RunRepository,
        private readonly projects: ProjectRepository,
        private readonly urlIdGenerator: UrlIdGenerator,
        private readonly discovery: UrlDiscoveryService,
        private readonly screenshotter: Screenshotter,
        private readonly runComparer: RunComparer,
        private readonly events: RunEvents,
    ) {}

    public async execute(job: RunJob, retry?: Run): Promise<Run> {
        const run = await this.pendingRun(job.runId);

        try {
            job.checkpoint();
            const started = performance.now();
            const scraping: RunActivity = { step: 'scraping', startedAt: new Date().toISOString() };
            await this.update(run.id, { status: 'running', retryOf: retry?.id, activity: scraping });

            const project = await this.projects.ensure(run.url);
            const baselineId = await this.runs.getApproved(run.urlId);
            const baseline = baselineId ? await this.runs.find(baselineId) : undefined;
            const pages = retry
                ? { urls: retry.urls, pending: retry.pending, failures: [] }
                : await this.discover(run, project, job, scraping, baseline);
            if (!pages.urls.length) throw new Error('No matching pages found. Check the URL selection and filters.');
            const urlIds = retry?.urlIds ?? this.urlIdGenerator.forPages(pages.urls, baseline);
            const discovered = performance.now();

            const captured = await this.capture(project, pages, urlIds, job, retry);
            const comparing = performance.now();
            const comparisons = await this.compare(captured, baselineId ?? run.id, job);

            job.finish();
            const finished = performance.now();
            const completed = await this.runs.complete(run, baselineId, comparisons, {
                discoveryMs: Math.round(discovered - started),
                captureMs: Math.round(comparing - discovered),
                comparisonMs: Math.round(finished - comparing),
                totalMs: Math.round(finished - started),
            });
            await this.events.changed(completed);
            return completed;
        } catch (error) {
            return this.handleFailure(job, error);
        }
    }

    public async cancelInterrupted(runId: string): Promise<Run> {
        await this.pendingRun(runId);
        return this.update(runId, { status: 'cancelled', activity: undefined });
    }

    private async pendingRun(id: string): Promise<Run> {
        const run = await this.runs.get(id);
        if (run.status !== 'queued' && run.status !== 'running') {
            throw new RunError('This run has already finished.', 409);
        }
        return run;
    }

    private async discover(
        run: Run,
        project: Project,
        job: RunJob,
        scraping: RunActivity,
        baseline?: Run,
    ): Promise<CrawlResult> {
        const pages = await this.discovery.discover({
            startUrl: run.url,
            scan: project.scan,
            extraUrls: project.extraUrls,
            baselineUrls: baseline?.urls,
            onProgress: (done, total) => {
                job.checkpoint({ ...scraping, done, total });
            },
        });
        job.checkpoint();
        return pages;
    }

    private async capture(
        project: Project,
        pages: CrawlResult,
        urlIds: string[],
        job: RunJob,
        retry?: Run,
    ): Promise<Run> {
        const resolutions = resolutionsOf(retry?.resolutions ?? project.resolutions);
        const activity: RunActivity = {
            step: 'capturing',
            startedAt: new Date().toISOString(),
            done: 0,
            total: pages.urls.length * resolutions.length,
        };
        let progress = await this.update(job.runId, {
            ...pages,
            urlIds,
            resolutions,
            mode: project.scan.mode,
            captures: [],
            activity,
        });

        job.checkpoint();
        await this.screenshotter.start({
            runId: job.runId,
            urls: pages.urls,
            urlIds,
            resolutions,
            screenshotScript: project.screenshotScript,
            scan: project.scan,
            retry,
            // Screenshotter serializes callbacks and drains all workers before returning.
            onCapture: async capture => {
                const captures = [...(progress.captures ?? []), capture];
                progress = await this.update(job.runId, {
                    captures,
                    activity: { ...activity, done: captures.length },
                });
                this.events.emit('screenshot', capture);
                job.checkpoint();
            },
        });

        if (!progress.captures?.some(capture => capture.status === 'captured')) {
            throw new Error(progress.captures?.[0]?.message || 'All screenshots failed.');
        }
        return progress;
    }

    private async compare(run: Run, baselineId: string, job: RunJob): Promise<PageComparison[]> {
        const activity: RunActivity = {
            step: 'comparing',
            startedAt: new Date().toISOString(),
            done: 0,
            total: run.activity?.total,
        };
        await this.update(run.id, { activity });
        return this.runComparer.compare(baselineId, run.id, (done, total) => {
            job.checkpoint({ ...activity, done, total });
        });
    }

    private async handleFailure(job: RunJob, error: unknown): Promise<Run> {
        if (job.cancelled) {
            return this.update(job.runId, { status: 'cancelled', activity: undefined });
        }

        job.finish();
        const message = error instanceof Error ? error.message : String(error);
        try {
            await this.update(job.runId, { status: 'failed', error: message, activity: undefined });
        } catch (saveError) {
            console.error(saveError);
        }
        throw error;
    }

    private async update(id: string, patch: Partial<Run>): Promise<Run> {
        const run = await this.runs.update(id, patch);
        await this.events.changed(run);
        return run;
    }
}
