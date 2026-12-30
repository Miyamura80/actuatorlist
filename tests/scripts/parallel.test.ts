import { describe, expect, test } from "bun:test";
import { mapGrouped, mapLimit } from "../../scripts/parallel";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

describe("mapLimit", () => {
    test("returns results in input order, whatever finishes first", async () => {
        const finished: number[] = [];
        const out = await mapLimit([30, 5, 15], 3, async (ms, i) => {
            await wait(ms);
            finished.push(ms);
            return `${i}:${ms}`;
        });
        expect(finished).toEqual([5, 15, 30]);
        expect(out).toEqual(["0:30", "1:5", "2:15"]);
    });

    test("never runs more than the limit, and does reach it", async () => {
        let running = 0;
        let most = 0;
        await mapLimit(Array.from({ length: 20 }), 4, async () => {
            most = Math.max(most, ++running);
            await wait(1);
            running--;
        });
        expect(most).toBe(4);
    });

    test("after a failure starts nothing new, lets the rest finish, keeps the error", async () => {
        const boom = new Error("second");
        const started: number[] = [];
        const finished: number[] = [];
        const run = mapLimit([0, 1, 2, 3, 4], 2, async (n) => {
            started.push(n);
            if (n === 1) throw boom;
            await wait(5);
            finished.push(n);
        });
        expect(await run.catch((e: unknown) => e)).toBe(boom);
        expect(started).toEqual([0, 1]);
        expect(finished).toEqual([0]);
    });

    test("throws the first of several errors", async () => {
        const run = mapLimit([10, 1], 2, async (ms) => {
            await wait(ms);
            throw new Error(`after ${ms}`);
        });
        await expect(run).rejects.toThrow("after 1");
    });

    test("takes an empty list and refuses a limit that would do nothing", async () => {
        expect(await mapLimit([], 4, async () => 1)).toEqual([]);
        for (const limit of [0, Number.NaN])
            await expect(mapLimit([1], limit, async (n) => n)).rejects.toThrow(
                RangeError,
            );
    });
});

describe("mapGrouped", () => {
    const items = ["a1", "b1", "a2", "c1", "b2", "a3"];
    const key = (s: string) => s.charAt(0);

    test("one item per key at a time, keys in parallel, input order out", async () => {
        const running: string[] = [];
        const started: string[] = [];
        let most = 0;
        const out = await mapGrouped(items, key, 2, async (s) => {
            expect(running.map(key)).not.toContain(key(s));
            running.push(s);
            started.push(s);
            most = Math.max(most, running.length);
            await wait(s === "a1" ? 10 : 1);
            running.splice(running.indexOf(s), 1);
            return s.toUpperCase();
        });
        expect(most).toBe(2);
        expect(out).toEqual(items.map((s) => s.toUpperCase()));
        expect(started.filter((s) => key(s) === "a")).toEqual(["a1", "a2", "a3"]);
    });

    test("passes an error on unchanged", async () => {
        const boom = new Error("b1");
        const run = mapGrouped(items, key, 2, async (s) => {
            if (s === "b1") throw boom;
        });
        expect(await run.catch((e: unknown) => e)).toBe(boom);
    });
});
