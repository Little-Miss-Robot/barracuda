/** Order operations on the same key within one repository instance, including after a failed write. */
export function serializeByKey() {
    const pending = new Map<string, Promise<void>>();

    return async function run<T>(key: string, operation: () => Promise<T>): Promise<T> {
        const previous = pending.get(key) ?? Promise.resolve();
        const result = previous.then(operation);
        const tail = result.then(() => undefined, () => undefined);
        pending.set(key, tail);
        try {
            return await result;
        } finally {
            if (pending.get(key) === tail) pending.delete(key);
        }
    };
}
