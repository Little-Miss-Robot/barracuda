import { existsSync } from 'node:fs';
import { clockProvider, DefaultContainer, identifiersProvider } from '@littlemissrobot/highfive';
import { infrastructureProvider } from '@/dependencies/infrastructure';
import { storageProvider } from '@/dependencies/storage';
import { coreProvider } from '@/dependencies/core';
import { servicesProvider } from '@/dependencies/services';
import { controllersProvider } from '@/dependencies/controllers';
import { applicationProvider } from '@/dependencies/application';

if (existsSync('.env')) {
    process.loadEnvFile('.env');
}

const container = new DefaultContainer<{}>()
    .register(clockProvider)
    .register(identifiersProvider)
    .register(infrastructureProvider)
    .register(storageProvider)
    .register(coreProvider)
    .register(servicesProvider)
    .register(controllersProvider)
    .register(applicationProvider);

export default container;
