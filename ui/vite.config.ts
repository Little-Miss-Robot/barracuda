import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { existsSync } from 'node:fs';
import { Config } from '@/config/Config';

const envFile = new URL('../.env', import.meta.url);

if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
}

const config = new Config({
    apiPort: process.env.BARRACUDA_API_PORT ?? process.env.PORT,
    uiPort: process.env.BARRACUDA_UI_PORT,
});
const api = `http://localhost:${config.apiPort}`;

export default defineConfig({
    plugins: [react()],
    resolve: {
        alias: {
            '@/ui': fileURLToPath(new URL('./src', import.meta.url)),
            '@': fileURLToPath(new URL('../src', import.meta.url)),
        },
    },
    server: {
        port: config.uiPort,
        strictPort: true,
        proxy: {
            '/api': {
                target: api,
                timeout: 0,
                proxyTimeout: 0,
            },
            '^/runs/[^/]+/(images|diffs)/': api,
        },
    },
});
