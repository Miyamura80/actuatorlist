// The page behind a record: an archived copy counts as the original page,
// and a default port (old captures carry ":80") is dropped.
export function pageOf(url: unknown): string {
    if (typeof url !== "string") return "";
    const original = /^https?:\/\/web\.archive\.org\/web\/\d+[a-z_]*\/(.+)$/.exec(
        url,
    )?.[1];
    return (original ?? url)
        .replace(/^https?:\/\/(www\.)?/, "")
        .replace(/[?#].*$/, "")
        .replace(/^([^/]+):(80|443)(?=\/|$)/, "$1");
}
