export class ProjectError extends Error {
    constructor(message: string, public readonly status: number) {
        super(message);
    }

    public static notFound(): ProjectError {
        return new ProjectError('That project could not be found.', 404);
    }
}
