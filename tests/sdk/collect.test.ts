import { expect, test } from "bun:test";
import { collect } from "../../scripts/sdk-signals/collect";
import { FORUMS, type Forum } from "../../src/sdk/types";

// Forums are collected at the same time; the collectors here are stand-ins.

function standIns(fail?: Forum) {
    const events: string[] = [];
    const one = (f: Forum) => async () => {
        events.push(`start ${f}`);
        await new Promise((r) => setTimeout(r, 2));
        if (f === fail) throw new Error("no such page");
        return [];
    };
    const collectors = Object.fromEntries(FORUMS.map((f) => [f, one(f)])) as Record<
        Forum,
        () => Promise<[]>
    >;
    const save = (f: Forum) => events.push(`save ${f}`);
    return { events, collectors, save };
}

test("every forum starts before the first one is saved", async () => {
    const { events, collectors, save } = standIns();
    await collect(FORUMS, collectors, save);
    expect(events.slice(0, FORUMS.length)).toEqual(FORUMS.map((f) => `start ${f}`));
    expect(events).toHaveLength(FORUMS.length * 2);
});

test("a forum that fails is named, after the others are saved", async () => {
    const { events, collectors, save } = standIns("github");
    const error = await collect(FORUMS, collectors, save).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AggregateError);
    const { message, errors } = error as AggregateError;
    expect(message).toBe("collect github failed");
    expect((errors[0].cause as Error).message).toBe("no such page");
    expect(events.filter((e) => e.startsWith("save"))).toHaveLength(FORUMS.length - 1);
});
