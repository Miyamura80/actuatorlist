import { describe, expect, test } from "bun:test";
import { createHandler } from "@/server/app";
import { loadRegistry } from "@/server/registry";
import { createRouter } from "@/server/router";
import { SITE_URL } from "@/server/site";

const handler = createHandler(await loadRegistry());

function send(path: string, init: RequestInit & { host?: string } = {}) {
    const { host, ...rest } = init;
    const headers = new Headers(rest.headers);
    if (host) headers.set("host", host);
    return handler(new Request(`http://localhost${path}`, { ...rest, headers }));
}

describe("legacy domain redirect", () => {
    test("GET on getactuators.com is a 301 to the canonical origin, path and query kept", async () => {
        const res = await send("/actuators/robstride-02?x=1&y=two", {
            host: "getactuators.com",
        });
        expect(res.status).toBe(301);
        expect(res.headers.get("location")).toBe(
            `${SITE_URL}/actuators/robstride-02?x=1&y=two`,
        );
    });

    test("www hosts and HEAD redirect with 301", async () => {
        for (const host of [
            "www.getactuators.com",
            "www.actuatorlist.com",
            "GetActuators.com:443",
        ]) {
            const res = await send("/", { host, method: "HEAD" });
            expect(res.status).toBe(301);
            expect(res.headers.get("location")).toBe(`${SITE_URL}/`);
        }
    });

    test("POST to /mcp is a 308 so the method and body survive", async () => {
        const res = await send("/mcp", {
            host: "getactuators.com",
            method: "POST",
            headers: { "content-type": "application/json" },
            body: "{}",
        });
        expect(res.status).toBe(308);
        expect(res.headers.get("location")).toBe(`${SITE_URL}/mcp`);
    });

    test("the first X-Forwarded-Host value wins over Host", async () => {
        const res = await send("/llms.txt", {
            host: "internal.railway",
            headers: { "x-forwarded-host": "getactuators.com, proxy.example" },
        });
        expect(res.status).toBe(301);
        expect(res.headers.get("location")).toBe(`${SITE_URL}/llms.txt`);
    });

    test("actu.fyi and www.actu.fyi redirect with path and query kept", async () => {
        for (const host of ["actu.fyi", "www.actu.fyi", "ACTU.fyi:443"]) {
            for (const method of ["GET", "HEAD"]) {
                const res = await send("/metals?element=dy", { host, method });
                expect(res.status).toBe(301);
                expect(res.headers.get("location")).toBe(
                    `${SITE_URL}/metals?element=dy`,
                );
            }
        }
    });

    test("on actu.fyi, /mcp, /api and /healthz redirect too; POST gets a 308", async () => {
        const post = await send("/mcp", {
            host: "actu.fyi",
            method: "POST",
            body: "{}",
        });
        expect(post.status).toBe(308);
        expect(post.headers.get("location")).toBe(`${SITE_URL}/mcp`);
        for (const path of ["/api", "/healthz"]) {
            const res = await send(path, { host: "actu.fyi" });
            expect(res.status).toBe(301);
            expect(res.headers.get("location")).toBe(`${SITE_URL}${path}`);
        }
    });

    test("only exact hosts redirect, so lookalikes are served normally", async () => {
        for (const host of [
            "actu.fyi.evil.example",
            "notactu.fyi",
            "evil.actu.fyi",
            "evil.example",
        ]) {
            const res = await send("/healthz", { host });
            expect(res.status).toBe(200);
            expect(res.headers.get("location")).toBeNull();
        }
    });

    test("the path cannot change the redirect origin", async () => {
        for (const path of [
            "//evil.example/x",
            "/@evil.example",
            "/.evil.example",
            "/?next=https://evil.example",
        ]) {
            const res = await send(path, { host: "actu.fyi" });
            const location = new URL(res.headers.get("location") ?? "");
            expect(location.origin).toBe(new URL(SITE_URL).origin);
        }
    });

    test("canonical and local hosts are served normally", async () => {
        expect((await send("/healthz", { host: "actuatorlist.com" })).status).toBe(200);
        expect((await send("/healthz")).status).toBe(200);
        const forwarded = await send("/healthz", {
            host: "getactuators.com",
            headers: { "x-forwarded-host": "actuatorlist.com" },
        });
        expect(forwarded.status).toBe(200);
    });
});

describe("router wildcard", () => {
    test('"*" matches every path', () => {
        const match = createRouter([{ path: "*", handler: () => null }]);
        expect(match(new Request("http://x/"))).toHaveLength(1);
        expect(match(new Request("http://x/a/b/c.md"))).toHaveLength(1);
    });
});
