import path from 'node:path';
import express, { type Express } from 'express';
import type { ScreenshotsController } from '@/controllers/ScreenshotsController';
import type { ApiRouter } from '@/http/ApiRouter';
import { appErrorHandler } from '@/http/middleware/appErrorHandler';

export class Application {
    public readonly app: Express = express();

    constructor(api: ApiRouter, screenshots: ScreenshotsController) {
        this.app.use(express.urlencoded({ extended: false }));
        this.app.use(express.static(path.join(process.cwd(), 'public')));

        this.app.use(screenshots.router);
        this.app.use('/api', api.router);

        this.app.use((_request, response) => {
            response.status(404).type('html').send('That page does not exist.');
        });
        
        this.app.use(appErrorHandler);
    }
}
