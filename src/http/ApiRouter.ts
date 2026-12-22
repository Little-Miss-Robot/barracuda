import { json, Router } from 'express';
import type { ProjectsController } from '@/http/controllers/ProjectsController';
import type { RunsController } from '@/http/controllers/RunsController';
import { apiErrorHandler } from '@/http/middleware/apiErrorHandler';

export class ApiRouter {
    public readonly router = Router();

    constructor(projects: ProjectsController, runs: RunsController) {
        this.router.use(json());
        
        this.router.use('/projects', projects.router);
        this.router.use('/runs', runs.router);

        this.router.use((_request, response) => {
            response.status(404).json({ error: 'That resource could not be found.' });
        });

        this.router.use(apiErrorHandler);
    }
}
