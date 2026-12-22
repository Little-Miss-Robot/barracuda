import path from 'node:path';
import express, { type Express } from 'express';
import type { ScreenshotsController } from '@/http/controllers/ScreenshotsController';
import type { ApiRouter } from '@/http/ApiRouter';
import { appErrorHandler } from '@/http/middleware/appErrorHandler';

export class Application {
    public readonly app: Express = express();

    constructor(api: ApiRouter, screenshots: ScreenshotsController) {
        this.registerMiddleware();
        this.registerRoutes(api, screenshots);
        this.registerErrorHandlers();
    }

    private registerMiddleware(): void {
        this.app.use(express.urlencoded({ extended: false }));
        this.app.use(express.static(path.join(process.cwd(), 'public')));
    }

    private registerRoutes(api: ApiRouter, screenshots: ScreenshotsController): void {
        this.app.use(screenshots.router);
        this.app.use('/api', api.router);
    }

    private registerErrorHandlers(): void {
        this.app.use((_request, response) => {
            response.status(404).type('html').send('That page does not exist.');
        });

        this.app.use(appErrorHandler);
    }
}