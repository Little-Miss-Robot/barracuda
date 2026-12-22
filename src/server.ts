import container from '@/container';

const { apiPort } = container.make('config');
const { app } = container.make('application');

const server = app.listen(apiPort, () => {
    process.send?.('ready');
    process.stdout.write(`Barracuda API at http://localhost:${apiPort}\n`);
});

server.requestTimeout = 0;
