const { fork, spawn } = require('node:child_process');

/**
 * Get the development environment running with API and UI processes.
 */
const api = fork('src/server.ts', { execArgv: ['--import', 'tsx'] });

let ui;
let stopping = false;

/**
 * Stop API and UI processes.
 * @param {number} code
 */
function stop(code) {
    if (stopping) {
        return;
    }

    stopping = true;

    if (code) {
        process.exitCode = code;
    }

    ui?.kill();
    api.kill();
}

/**
 * Start the UI process once the API is ready.
 */
api.once('message', message => {
    // If the API is not ready or we are stopping, do nothing.
    if (stopping || message !== 'ready') {
        return;
    }

    // Start the UI process using Vite once the API is ready.
    ui = spawn(process.execPath, ['--import', 'tsx', 'node_modules/vite/bin/vite.js', '--configLoader', 'native'], { cwd: 'ui', stdio: 'inherit' });

    // Handle UI process exit.
    ui.once('exit', stop);
});

/**
 * Stop all processes when the API exits or the process receives termination signals.
 */
api.once('exit', stop);
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
