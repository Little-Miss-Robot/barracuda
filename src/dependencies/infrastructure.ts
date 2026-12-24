import type { Logger, ServiceProvider } from '@littlemissrobot/highfive';
import { LocalFilesystem } from '@/core/LocalFilesystem';
import UrlIdGenerator from '@/core/UrlIdGenerator';
import FileLogger from '@/core/FileLogger';
import { Config } from '@/config/Config';

export type InfrastructureDependencies = {
    config: () => Config;
    filesystem: () => LocalFilesystem;
    logger: () => Logger;
    urlIdGenerator: () => UrlIdGenerator;
};

export const infrastructureProvider: ServiceProvider<InfrastructureDependencies> = {
    register(container) {
        container.singleton('config', () => {
            return new Config({
                apiPort: process.env.BARRACUDA_API_PORT ?? process.env.PORT,
                uiPort: process.env.BARRACUDA_UI_PORT,
                storage: process.env.BARRACUDA_STORAGE_PATH,
                concurrency: process.env.BARRACUDA_CONCURRENCY,
            });
        });

        container.singleton('filesystem', () => {
            return new LocalFilesystem(container.make('config').storage);
        });

        container.singleton('logger', () => {
            return new FileLogger(
                container.make('filesystem'),
            );
        });

        container.singleton('urlIdGenerator', () => {
            return new UrlIdGenerator();
        });
    },
};
