import type { ServiceProvider } from '@littlemissrobot/highfive';
import type { InfrastructureDependencies } from '@/dependencies/infrastructure';
import type { StorageDependencies } from '@/dependencies/storage';
import type { CoreDependencies } from '@/dependencies/core';
import { ProjectsService } from '@/services/ProjectsService';
import { RunsService } from '@/services/RunsService';
import { ScreenshotsService } from '@/services/ScreenshotsService';

export type ServicesDependencies = {
    projectsService: () => ProjectsService;
    runsService: () => RunsService;
    screenshotsService: () => ScreenshotsService;
};

type Requirements = Pick<StorageDependencies, 'projects'>
    & Pick<CoreDependencies, 'tester'>
    & Pick<InfrastructureDependencies, 'filesystem'>;

export const servicesProvider: ServiceProvider<ServicesDependencies, Requirements> = {
    register(container) {
        container.singleton('projectsService', () => {
            return new ProjectsService(container.make('projects'));
        });

        container.singleton('runsService', () => {
            return new RunsService(container.make('tester'));
        });

        container.singleton('screenshotsService', () => {
            return new ScreenshotsService(container.make('filesystem'));
        });
    },
};
