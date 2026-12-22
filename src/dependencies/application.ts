import type { ServiceProvider } from '@littlemissrobot/highfive';
import type { ControllersDependencies } from '@/dependencies/controllers';
import { ApiRouter } from '@/http/ApiRouter';
import { Application } from '@/http/Application';

export type ApplicationDependencies = {
    apiRouter: () => ApiRouter;
    application: () => Application;
};

export const applicationProvider: ServiceProvider<ApplicationDependencies, ControllersDependencies> = {
    register(container) {
        container.singleton('apiRouter', () => {
            return new ApiRouter(container.make('projectsController'), container.make('runsController'));
        });

        container.singleton('application', () => {
            return new Application(container.make('apiRouter'), container.make('screenshotsController'));
        });
    },
};
