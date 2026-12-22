import type { ProjectRepository } from '@/core/ProjectRepository';
import type { Project } from '@/entities/Project';
import { ProjectError } from '@/errors/ProjectError';
import type { ProjectPatch, ProjectWrite } from '@/utils/projects';

export class ProjectsService {
    constructor(private readonly projects: ProjectRepository) {}

    public list(): Promise<Project[]> {
        return this.projects.list();
    }

    public async get(urlId: string): Promise<Project> {
        const project = await this.projects.get(urlId);

        if (!project) {
            throw ProjectError.notFound();
        }

        return project;
    }

    public create(input: ProjectWrite): Promise<Project> {
        return this.projects.create(input);
    }

    public update(urlId: string, patch: ProjectPatch): Promise<Project> {
        return this.projects.update(urlId, patch);
    }

    public delete(urlId: string): Promise<void> {
        return this.projects.delete(urlId);
    }
}
