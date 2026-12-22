import { Filesystem, Logger } from '@littlemissrobot/highfive';
import type { RunRepository } from '@/core/RunRepository';
import { PixelImageComparator } from '@/core/PixelImageComparator';
import { resolutionsOf } from '@/utils/projects';
import { diffPath, screenshotCandidates } from '@/utils/screenshots';
import { Run } from '@/entities/Run';
import { Shot } from '@/entities/Shot';
import { PageComparison } from '@/entities/PageComparison';

export class RunComparer {

    private readonly filesystem: Filesystem;
    private readonly runs: RunRepository;
    private readonly imageComparer: PixelImageComparator;
    private readonly logger: Logger;

    constructor(
        filesystem: Filesystem,
        runs: RunRepository,
        imageComparer: PixelImageComparator,
        logger: Logger,
    ) {
        this.filesystem = filesystem;
        this.runs = runs;
        this.imageComparer = imageComparer;
        this.logger = logger;
    }

    public async repairComparisons(run: Run): Promise<Run | undefined> {
        const missing = !run.comparisons.length && run.baselineRunId !== undefined;
        const incompatible = run.comparisons.some(item => item.message?.includes('dimensions must match'));
        if (run.status !== 'complete' || !run.urlIds.length || (!missing && !incompatible)) return undefined;

        return this.runs.withProject(run.urlId, async () => {
            const baselineRunId = run.baselineRunId ?? await this.runs.getApproved(run.urlId);
            if (!baselineRunId || !await this.runs.exists(baselineRunId)) return undefined;

            const comparisons = await this.compare(baselineRunId, run.id);
            return this.runs.update(run.id, { comparisons, baselineRunId });
        });
    }

    public async compare(
        runAId: string,
        runBId: string,
        progress?: (done: number, total: number) => void,
    ): Promise<PageComparison[]> {

        this.logger.info(`Start comparing runs ${runAId} vs ${runBId}`);

        const runA = await this.runs.find(runAId);
        const runB = await this.runs.find(runBId);

        if (! runA || ! runB) {
            throw new Error('One of the runs could not be found');
        }

        const shotsA = shotsFor(runA);
        const shotsB = shotsFor(runB);
        const results: PageComparison[] = [];

        const total = new Set([...shotsA.keys(), ...shotsB.keys()]).size;
        const report = () => progress?.(results.length, total);

        for (const [key, shot] of shotsB) {
            report();
            if (!shotsA.has(key) && !await this.findScreenshot(runBId, shot)) {
                results.push({ ...shot, status: 'error', message: 'The new screenshot is missing.' });
                continue;
            }

            if (!shotsA.has(key)) {
                results.push({
                    urlId: shot.urlId,
                    url: shot.url,
                    resolution: shot.resolution,
                    status: 'added',
                });
                continue;
            }

            results.push(await this.comparePage(runAId, runBId, shot));
        }

        for (const [key, shot] of shotsA) {
            if (!shotsB.has(key)) {
                report();
                results.push({
                    urlId: shot.urlId,
                    url: shot.url,
                    resolution: shot.resolution,
                    status: 'removed',
                });
            }
        }

        report();
        return results;
    }

    private async comparePage(
        runAId: string,
        runBId: string,
        shot: Shot,
    ): Promise<PageComparison> {

        this.logger.info(`Start comparing page ${shot.url}`);

        const beforePath = await this.findScreenshot(runAId, shot);
        const afterPath = runAId === runBId ? beforePath : await this.findScreenshot(runBId, shot);

        if (!beforePath || !afterPath) {
            return {
                urlId: shot.urlId,
                url: shot.url,
                resolution: shot.resolution,
                status: 'error',
                message: 'One of the screenshots is missing.',
            };
        }

        const unchanged: PageComparison = {
            ...shot,
            status: 'unchanged',
            score: 0,
            differentPixels: 0,
        };

        if (beforePath === afterPath) {
            return unchanged;
        }

        try {
            const [before, after] = await Promise.all([
                this.filesystem.read(beforePath),
                this.filesystem.read(afterPath),
            ]);

            if (Buffer.compare(before, after) === 0) {
                return unchanged;
            }

            const result = this.imageComparer.compare(before, after);

            if (result.differentPixels === 0) {
                return unchanged;
            }

            this.logger.info(`Difference: ${result.score.toFixed(2)}%, changed pixels: ${result.differentPixels}`);

            await this.filesystem.write(diffPath(runBId, shot.urlId, shot.resolution), result.diffImage);

            return {
                urlId: shot.urlId,
                url: shot.url,
                resolution: shot.resolution,
                status: 'changed',
                score: result.score,
                differentPixels: result.differentPixels,
            };
        } catch (error) {
            this.logger.error(`Error comparing page ${shot.url}`);

            return {
                urlId: shot.urlId,
                url: shot.url,
                resolution: shot.resolution,
                status: 'error',
                message: error instanceof Error ? error.message : String(error),
            };
        }
    }

    private async findScreenshot(runId: string, shot: Shot): Promise<string | undefined> {
        for (const path of screenshotCandidates(runId, shot.urlId, shot.resolution, 'images')) {
            if (await this.filesystem.exists(path)) {
                return path;
            }
        }

        return undefined;
    }
}

function shotsFor(run: Run): Map<string, Shot> {
    const shots = new Map<string, Shot>();

    run.urlIds.forEach((urlId, index) => {
        for (const resolution of resolutionsOf(run.resolutions)) {
            shots.set(`${urlId}:${resolution.width}x${resolution.height}`, {
                urlId,
                url: run.urls[index] ?? urlId,
                resolution,
            });
        }
    });

    return shots;
}