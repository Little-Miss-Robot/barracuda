export async function withResource<T>(operation: () => Promise<T>, close: () => Promise<void>): Promise<T> {
    let result: T;

    try {
        result = await operation();
    } catch (error) {
        // Keep the original error if cleanup also fails.
        await close().catch(() => undefined);
        throw error;
    }

    await close();
    
    return result;
}
