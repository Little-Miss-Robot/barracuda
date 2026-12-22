import { Router, type Request, type Response } from 'express';
import { RunError } from '@/errors/RunError';
import { createRunBody } from '@/http/validation/runs';
import type { RunsService } from '@/services/RunsService';
import { runIdPattern } from '@/utils/projects';

type RunRequest = Request<{ runId: string }>;

export class RunsController {
    private runs: RunsService;
    
    public readonly router = Router();
    
    constructor(runs: RunsService) {
        this.runs = runs;

        this.registerRoutes();
    }

    /**
     * Register the runs routes.
     * @returns {void}
     */
    private registerRoutes(): void {
        this.router.param('runId', (_request, _response, next, id: string) => {
            next(runIdPattern.test(id) ? undefined : RunError.notFound());
        });

        this.router.get('/', this.list);
        this.router.post('/', this.create);
        this.router.get('/:runId', this.get);
        this.router.post('/:runId/approve', this.approve);
        this.router.delete('/:runId', this.delete);
    }

    /**
     * Return all runs and their baseline approval status.
     * @param _request
     * @param response
     * @returns {Promise<void>}
     */
    private list = async (_request: Request, response: Response) => {
        response.json(await this.runs.list());
    };

    /**
     * Queue a scan and return HTTP 202 without waiting for it to finish.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private create = async (request: Request, response: Response) => {
        const { url } = createRunBody.parse(request.body);
        const details = await this.runs.create(url);
        
        response.status(202).json(details);
    };

    /**
     * Return the details of a single run.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private get = async (request: RunRequest, response: Response) => {
        response.json(await this.runs.get(request.params.runId));
    };

    /**
     * Approve the run as the project baseline and return its updated details.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private approve = async (request: RunRequest, response: Response) => {
        response.json(await this.runs.approve(request.params.runId));
    };

    /**
     * Delete the run and respond with HTTP 204.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private delete = async (request: RunRequest, response: Response) => {
        await this.runs.delete(request.params.runId);
        
        response.status(204).end();
    };
}
