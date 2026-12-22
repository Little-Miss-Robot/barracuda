import type { ErrorRequestHandler } from 'express';

export const appErrorHandler: ErrorRequestHandler = (error, _request, response, next) => {
    if (response.headersSent) {
        next(error);
        return;
    }

    console.error(error);
    response.status(500).type('html').send('The request could not be completed.');
};
