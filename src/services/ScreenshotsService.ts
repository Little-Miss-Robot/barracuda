import type { Filesystem } from '@littlemissrobot/highfive';
import type { Resolution } from '@/entities/Resolution';
import { runIdPattern, urlIdPattern } from '@/utils/projects';
import { screenshotCandidates } from '@/utils/screenshots';

export class ScreenshotsService {
    constructor(private readonly filesystem: Filesystem) {}

    public async get(
        runId: string,
        urlId: string,
        kind: 'images' | 'diffs',
        resolution?: Resolution,
    ): Promise<Uint8Array | undefined> {
        if (!runIdPattern.test(runId) || !urlIdPattern.test(urlId)) {
            return undefined;
        }

        for (const path of screenshotCandidates(runId, urlId, resolution, kind)) {
            if (await this.filesystem.exists(path)) {
                return this.filesystem.read(path);
            }
        }

        return undefined;
    }
}
