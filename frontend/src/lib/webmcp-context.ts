// The part of WebMCP a page needs to offer its own tools (see webmcp.ts),
// apart from the site-wide tools and the catalog they answer from.

export type Args = Record<string, unknown>;

interface ToolResult {
    content: { type: "text"; text: string }[];
    structuredContent?: unknown;
    isError?: boolean;
}

export interface WebMcpTool {
    name: string;
    title?: string;
    description: string;
    inputSchema: Record<string, unknown>;
    annotations?: { readOnlyHint?: boolean };
    execute: (args: Args) => Promise<ToolResult>;
}

interface ModelContext {
    registerTool?: (tool: WebMcpTool, options?: { signal?: AbortSignal }) => unknown;
    provideContext?: (init: { tools: WebMcpTool[] }) => unknown;
}

export const SITE = "https://actuatorlist.com";

export function result(data: unknown, isError = false): ToolResult {
    return {
        content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
        structuredContent: data,
        ...(isError ? { isError } : {}),
    };
}

export function str(v: unknown): string {
    return typeof v === "string" ? v.trim() : "";
}

export function numOrNull(v: unknown): number | null {
    return typeof v === "number" && Number.isFinite(v) ? v : null;
}

// Shortlist rows carry site paths; tool results give absolute URLs.
export function absoluteRows<T extends { page_path: string }>(rows: T[]) {
    return rows.map(({ page_path, ...c }) => ({ ...c, page_url: `${SITE}${page_path}` }));
}

export function getModelContext(): ModelContext | null {
    const doc = (document as unknown as { modelContext?: ModelContext }).modelContext;
    const nav = (navigator as unknown as { modelContext?: ModelContext }).modelContext;
    return doc ?? nav ?? null;
}

// Tools that only make sense while one page is mounted (they drive its UI).
// Returns a cleanup that unregisters them; needs registerTool's AbortSignal.
export function registerPageTools(tools: WebMcpTool[]): () => void {
    const mc = typeof document === "undefined" ? null : getModelContext();
    if (!mc || typeof mc.registerTool !== "function") return () => {};
    const controller = new AbortController();
    try {
        for (const t of tools) mc.registerTool(t, { signal: controller.signal });
    } catch {
        // Same policy as registerWebMcp: never break the page.
    }
    return () => controller.abort();
}
