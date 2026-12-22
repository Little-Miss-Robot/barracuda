export class RunError extends Error {
    constructor(message: string, public readonly status: number) {
        super(message);
    }

    public static notFound(): RunError {
        return new RunError('That run could not be found.', 404);
    }
}
