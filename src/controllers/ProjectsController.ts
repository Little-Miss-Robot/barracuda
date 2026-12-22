import { Router, type Request, type Response } from 'express';
import { ProjectError } from '@/errors/ProjectError';
import { createProjectBody, updateProjectBody } from '@/http/validation/projects';
import type { ProjectsService } from '@/services/ProjectsService';
import { urlIdPattern } from '@/utils/projects';

type ProjectRequest = Request<{ urlId: string }, unknown, unknown>;

export class ProjectsController {
    private projects: ProjectsService;
    
    public readonly router = Router();

    constructor(projects: ProjectsService) {
        this.projects = projects;

        this.registerRoutes();
    }

    private registerRoutes(): void {
        this.router.param('urlId', (_request, _response, next, id: string) => {
            if (!urlIdPattern.test(id)) {
                next(ProjectError.notFound());
                
                return;
            }

            next();
        });

        this.router.get('/', this.list);
        this.router.post('/', this.create);
        this.router.get('/:urlId', this.get);
        this.router.patch('/:urlId', this.update);
        this.router.delete('/:urlId', this.delete);
    }

    private list = async (_request: Request, response: Response) => {
        response.json(await this.projects.list());
    };

    private create = async (request: Request, response: Response) => {
        const input = createProjectBody.parse(request.body);
        const project = await this.projects.create(input);
        
        response.status(201).json(project);
    };

    private get = async (request: ProjectRequest, response: Response) => {
        response.json(await this.projects.get(request.params.urlId));
    };

    private update = async (request: ProjectRequest, response: Response) => {
        const patch = updateProjectBody.parse(request.body);
        
        response.json(await this.projects.update(request.params.urlId, patch));
    };

    private delete = async (request: ProjectRequest, response: Response) => {
        await this.projects.delete(request.params.urlId);
        
        response.status(204).end();
    };
}
