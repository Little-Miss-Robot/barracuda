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

    private list = async (_request: Request, response: Response) => {
        response.json(await this.runs.list());
    };

    private create = async (request: Request, response: Response) => {
        const { url } = createRunBody.parse(request.body);
        const details = await this.runs.create(url);
        
        response.status(202).json(details);
    };

    private get = async (request: RunRequest, response: Response) => {
        response.json(await this.runs.get(request.params.runId));
    };

    private approve = async (request: RunRequest, response: Response) => {
        response.json(await this.runs.approve(request.params.runId));
    };

    private delete = async (request: RunRequest, response: Response) => {
        await this.runs.delete(request.params.runId);
        
        response.status(204).end();
    };
}
