import type { ServiceProvider } from '@littlemissrobot/highfive';
import type { ServicesDependencies } from '@/dependencies/services';
import { ProjectsController } from '@/http/controllers/ProjectsController';
import { RunsController } from '@/http/controllers/RunsController';
import { ScreenshotsController } from '@/http/controllers/ScreenshotsController';

export type ControllersDependencies = {
    projectsController: () => ProjectsController;
    runsController: () => RunsController;
    screenshotsController: () => ScreenshotsController;
};

export const controllersProvider: ServiceProvider<ControllersDependencies, ServicesDependencies> = {
    register(container) {
        container.singleton('projectsController', () => {
            return new ProjectsController(container.make('projectsService'));
        });

        container.singleton('runsController', () => {
            return new RunsController(container.make('runsService'));
        });

        container.singleton('screenshotsController', () => {
            return new ScreenshotsController(container.make('screenshotsService'));
        });
    },
};
