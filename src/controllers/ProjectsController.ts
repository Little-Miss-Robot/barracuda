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

    /**
     * Register the projects routes.
     * @returns {void}
     */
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

    /**
     * Return all projects.
     * @param _request
     * @param response
     * @returns {Promise<void>}
     */
    private list = async (_request: Request, response: Response): Promise<void> => {
        response.json(await this.projects.list());
    };

    /**
     * Validate the project settings and return the new project with HTTP 201.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private create = async (request: Request, response: Response): Promise<void> => {
        const input = createProjectBody.parse(request.body);
        const project = await this.projects.create(input);
        
        response.status(201).json(project);
    };

    /**
     * Return the project identified by its URL ID.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private get = async (request: ProjectRequest, response: Response): Promise<void> => {
        response.json(await this.projects.get(request.params.urlId));
    };

    /**
     * Apply the supplied settings and return the updated project.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private update = async (request: ProjectRequest, response: Response): Promise<void> => {
        const patch = updateProjectBody.parse(request.body);
        
        response.json(await this.projects.update(request.params.urlId, patch));
    };

    /**
     * Delete the project and its runs and respond with HTTP 204.
     * @param request
     * @param response
     * @returns {Promise<void>}
     */
    private delete = async (request: ProjectRequest, response: Response): Promise<void> => {
        await this.projects.delete(request.params.urlId);
        
        response.status(204).end();
    };
}
