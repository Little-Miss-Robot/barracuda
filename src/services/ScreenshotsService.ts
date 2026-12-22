import sharp from 'sharp';
import type { Filesystem } from '@littlemissrobot/highfive';
import type { Resolution } from '@/entities/Resolution';
import { runIdPattern, urlIdPattern } from '@/utils/projects';
import { screenshotCandidates } from '@/utils/screenshots';

export class ScreenshotsService {
    constructor(private readonly filesystem: Filesystem) {}

    /**
     * Read a screenshot or diff, returning undefined for invalid IDs or missing files.
     * @param runId
     * @param urlId
     * @param kind
     * @param [resolution]
     * @param [thumbnail] Return a cached 320×200 preview.
     * @returns {Promise<Uint8Array | undefined>}
     */
    public async get(
        runId: string,
        urlId: string,
        kind: 'images' | 'diffs',
        resolution?: Resolution,
        thumbnail = false,
    ): Promise<Uint8Array | undefined> {
        if (!runIdPattern.test(runId) || !urlIdPattern.test(urlId)) {
            return undefined;
        }

        for (const path of screenshotCandidates(runId, urlId, resolution, kind)) {
            if (await this.filesystem.exists(path)) {
                if (!thumbnail) return this.filesystem.read(path);
                const preview = path + '.preview.png';
                if (await this.filesystem.exists(preview)) return this.filesystem.read(preview);
                const bytes = await sharp(await this.filesystem.read(path))
                    .resize(320, 200, { position: 'top' }).png().toBuffer();
                await this.filesystem.write(preview, bytes);
                return bytes;
            }
        }

        return undefined;
    }
}
