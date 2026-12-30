// Bounded concurrency for the scripts. Results always come back in input order,
// so a report or a data file does not depend on which request finished first.

// www.example.com and example.com are one site.
export const siteOf = (url: string) => new URL(url).host.replace(/^www\./, "");

// Runs `fn` over the items, at most `limit` at a time. After a failure no new
// item starts; the ones in flight finish first, so nothing is left running,
// and then the first error is thrown unchanged.
export async function mapLimit<T, R>(
    items: readonly T[],
    limit: number,
    fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
    if (!(limit >= 1)) throw new RangeError(`limit must be at least 1, got ${limit}`);
    const out = new Array<R>(items.length);
    const queue = items.entries();
    let failure: { error: unknown } | undefined;
    const worker = async () => {
        // The workers share one iterator, so each item is taken once.
        for (const [i, item] of queue) {
            try {
                out[i] = await fn(item, i);
            } catch (error) {
                failure ??= { error };
            }
            if (failure) return;
        }
    };
    await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
    if (failure) throw failure.error;
    return out;
}

// Like mapLimit, but items that share a key (a site, a file name) run one after
// another, in input order; `limit` bounds how many keys are worked on at once.
// Other keys already started finish their items before an error is thrown.
export async function mapGrouped<T, R>(
    items: readonly T[],
    keyOf: (item: T) => string,
    limit: number,
    fn: (item: T) => Promise<R>,
): Promise<R[]> {
    const groups = Map.groupBy(items.entries(), ([, item]) => keyOf(item));
    const out = new Array<R>(items.length);
    await mapLimit([...groups.values()], limit, async (group) => {
        for (const [i, item] of group) out[i] = await fn(item);
    });
    return out;
}
