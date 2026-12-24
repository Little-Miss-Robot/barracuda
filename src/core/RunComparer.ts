import { Filesystem, Logger } from '@littlemissrobot/highfive';
import { KeyValueStore } from '@/contracts/KeyValueStore';
import { PixelImageComparator } from '@/core/PixelImageComparator';
import { resolutionsOf } from '@/utils/projects';
import { diffPath, screenshotCandidates } from '@/utils/screenshots';
import { Run } from '@/entities/Run';
import { Shot } from '@/entities/Shot';
import { PageComparison } from '@/entities/PageComparison';

export class RunComparer {

    private readonly filesystem: Filesystem;
    private readonly runStorage: KeyValueStore<Run>;
    private readonly imageComparer: PixelImageComparator;
    private readonly logger: Logger;

    constructor(
        filesystem: Filesystem,
        runStorage: KeyValueStore<Run>,
        imageComparer: PixelImageComparator,
        logger: Logger,
    ) {
        this.filesystem = filesystem;
        this.runStorage = runStorage;
        this.imageComparer = imageComparer;
        this.logger = logger;
    }

    public async compare(runAId: string, runBId: string): Promise<PageComparison[]> {

        this.logger.info(`Start comparing runs ${runAId} vs ${runBId}`);

        const runA = await this.runStorage.get(runAId);
        const runB = await this.runStorage.get(runBId);

        if (! runA || ! runB) {
            throw new Error('One of the runs could not be found');
        }

        const shotsA = shotsFor(runA);
        const shotsB = shotsFor(runB);
        const results: PageComparison[] = [];

        for (const [key, shot] of shotsB) {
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
                results.push({
                    urlId: shot.urlId,
                    url: shot.url,
                    resolution: shot.resolution,
                    status: 'removed',
                });
            }
        }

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