import type { ServiceProvider } from '@littlemissrobot/highfive';
import type { InfrastructureDependencies } from '@/dependencies/infrastructure';
import type { KeyValueStore } from '@/contracts/KeyValueStore';
import { FilesystemKeyValueStore } from '@/core/FilesystemKeyValueStore';
import type { Project } from '@/entities/Project';
import { ProjectRepository } from '@/core/ProjectRepository';
import { RunRepository } from '@/core/RunRepository';
import type { Run } from '@/entities/Run';

export type StorageDependencies = {
    idStorage: () => KeyValueStore<string>;
    runStorage: () => KeyValueStore<Run>;
    projectStorage: () => KeyValueStore<Project>;
    runRepository: () => RunRepository;
    projects: () => ProjectRepository;
};

type Requirements = Pick<InfrastructureDependencies, 'config' | 'filesystem' | 'urlIdGenerator'>;

export const storageProvider: ServiceProvider<StorageDependencies, Requirements> = {
    register(container) {
        container.singleton('idStorage', () => {
            return new FilesystemKeyValueStore<string>(
                container.make('filesystem'),
                'ids',
            );
        });

        container.singleton('runStorage', () => {
            return new FilesystemKeyValueStore<Run>(
                container.make('filesystem'),
                'run-data',
            );
        });

        container.singleton('projectStorage', () => {
            return new FilesystemKeyValueStore<Project>(
                container.make('filesystem'),
                'projects',
            );
        });

        container.singleton('runRepository', () => {
            return new RunRepository(
                container.make('runStorage'),
                container.make('idStorage'),
                container.make('filesystem'),
            );
        });

        container.singleton('projects', () => {
            return new ProjectRepository(
                container.make('projectStorage'),
                container.make('runRepository'),
                container.make('urlIdGenerator'),
                container.make('config'),
            );
        });
    },
};
