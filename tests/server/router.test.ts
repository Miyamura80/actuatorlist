import { describe, expect, test } from "bun:test";
import { createHandler } from "@/server/app";
import { loadRegistry } from "@/server/registry";
import { createRouter } from "@/server/router";

const match = createRouter([{ path: "/items/:id", handler: () => null }]);

function idOf(path: string): string | undefined {
    return match(new Request(`http://localhost${path}`))[0]?.params.id;
}

describe("router path params", () => {
    test("decodes percent-encoded segments", () => {
        expect(idOf("/items/a%20b")).toBe("a b");
    });

    test.each(["%E0", "%", "100%zz"])("keeps malformed segment %p as sent", (seg) => {
        expect(idOf(`/items/${seg}`)).toBe(seg);
    });

    test("a malformed API id is a JSON 404", async () => {
        const handler = createHandler(await loadRegistry());
        const res = await handler(new Request("http://localhost/api/v1/actuators/%E0"));
        expect(res.status).toBe(404);
        expect(res.headers.get("content-type")).toContain("application/problem+json");
    });
});
