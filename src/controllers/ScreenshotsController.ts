import { Router, type Request, type Response } from 'express';
import { screenshotQuery } from '@/http/validation/screenshots';
import type { ScreenshotsService } from '@/services/ScreenshotsService';
import { runIdPattern, urlIdPattern } from '@/utils/projects';

type ScreenshotRequest = Request<{ runId: string; urlId: string }>;

export class ScreenshotsController {
    private screenshots: ScreenshotsService;
    
    public readonly router = Router();

    constructor(screenshots: ScreenshotsService) {
        this.screenshots = screenshots;

        this.registerRoutes();
    }

    private registerRoutes(): void {
        this.router.get('/runs/:runId/images/:urlId', this.image);
        this.router.get('/runs/:runId/diffs/:urlId', this.diff);
    }

    private image = (request: ScreenshotRequest, response: Response) => {
        return this.serve(request, response, 'images');
    };

    private diff = (request: ScreenshotRequest, response: Response) => {
        return this.serve(request, response, 'diffs');
    };

    private async serve(request: ScreenshotRequest, response: Response, kind: 'images' | 'diffs'): Promise<void> {
        const { runId, urlId } = request.params;
        const { width, height } = request.query;
        
        const resolution = width === undefined && height === undefined
            ? undefined
            : screenshotQuery.safeParse({ width, height });

        if (!runIdPattern.test(runId) || !urlIdPattern.test(urlId) || resolution?.success === false) {
            this.notFound(response);
            return;
        }

        const bytes = await this.screenshots.get(runId, urlId, kind, resolution?.data);

        if (!bytes) {
            this.notFound(response);
            return;
        }

        response.type('png').send(Buffer.from(bytes));
    }

    private notFound(response: Response): void {
        response.status(404).type('text/plain').send('Image not found.');
    }
}
