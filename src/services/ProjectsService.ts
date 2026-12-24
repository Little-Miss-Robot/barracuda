import type { ProjectRepository } from '@/core/ProjectRepository';
import type { Project } from '@/entities/Project';
import { ProjectError } from '@/errors/ProjectError';
import type { ProjectPatch, ProjectWrite } from '@/utils/projects';

export class ProjectsService {
    constructor(private readonly projects: ProjectRepository) {}

    /**
     * Get all projects.
     * @returns {Promise<Project[]>}
     */
    public list(): Promise<Project[]> {
        return this.projects.list();
    }

    /**
     * Get a single project by URL ID.
     * @param urlId
     * @returns {Promise<Project>}
     */
    public async get(urlId: string): Promise<Project> {
        const project = await this.projects.get(urlId);

        if (!project) {
            throw ProjectError.notFound();
        }

        return project;
    }

    /**
     * Create a new project.
     * @param input
     * @returns {Promise<Project>}
     */
    public create(input: ProjectWrite): Promise<Project> {
        return this.projects.create(input);
    }

    /**
     * Update only the supplied project settings.
     * @param urlId
     * @param patch
     * @returns {Promise<Project>}
     */
    public update(urlId: string, patch: ProjectPatch): Promise<Project> {
        return this.projects.update(urlId, patch);
    }

    /**
     * Delete a project and its runs.
     * @param urlId
     * @returns {Promise<void>}
     */
    public delete(urlId: string): Promise<void> {
        return this.projects.delete(urlId);
    }
}
