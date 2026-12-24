import type { ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { ProjectError } from '@/errors/ProjectError';
import { RunError } from '@/errors/RunError';

export const apiErrorHandler: ErrorRequestHandler = (error, _request, response, next) => {
    if (response.headersSent) {
        next(error);

        return;
    }

    if (error instanceof ZodError) {
        response.status(400).json({ error: error.issues[0].message });
        
        return;
    }

    if (error instanceof ProjectError || error instanceof RunError) {
        response.status(error.status).json({ error: error.message });
        
        return;
    }

    if (error instanceof SyntaxError && 'type' in error && error.type === 'entity.parse.failed') {
        response.status(400).json({ error: 'The request body must be JSON.' });
        
        return;
    }

    console.error(error);
    response.status(500).json({ error: 'The request could not be completed.' });
};
