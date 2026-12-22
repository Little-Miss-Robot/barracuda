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

    /**
     * Register the screenshots routes.
     * @returns {void}
     */
    private registerRoutes(): void {
        this.router.get('/runs/:runId/images/:urlId', this.image);
        this.router.get('/runs/:runId/diffs/:urlId', this.diff);
    }

    /**
     * Serve the captured page as a PNG.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private image = (request: ScreenshotRequest, response: Response) => {
        return this.serve(request, response, 'images');
    };

    /**
     * Serve the visual differences from the baseline as a PNG.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private diff = (request: ScreenshotRequest, response: Response) => {
        return this.serve(request, response, 'diffs');
    };

    /**
     * Validate the IDs and optional dimensions before serving the requested PNG.
     * @param request
     * @param response
     * @param kind
     * @returns {Promise<void>}
     */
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

        const bytes = await this.screenshots.get(runId, urlId, kind, resolution?.data, request.query.thumbnail === '1');

        if (!bytes) {
            this.notFound(response);
            return;
        }

        response.type('png').send(Buffer.from(bytes));
    }

    /**
     * Send a plain-text 404 for an invalid or missing image.
     * @param response
     * @returns {void}
     */
    private notFound(response: Response): void {
        response.status(404).type('text/plain').send('Image not found.');
    }
}
