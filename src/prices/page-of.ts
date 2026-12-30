// A Common Crawl capture is cited by its entry in that crawl's public index,
// which names the page, the day and the file that holds it:
// https://index.commoncrawl.org/CC-MAIN-2023-50-index?url=<page>&output=json
const CC_INDEX =
    /^https:\/\/index\.commoncrawl\.org\/CC-MAIN-\d{4}-\d{2}-index\?url=([^&]+)/;

export const crawlCitation = (crawl: string, pageUrl: string): string =>
    `https://index.commoncrawl.org/${crawl}-index?url=${encodeURIComponent(pageUrl)}&output=json`;

export const isCrawlCitation = (url: string): boolean => CC_INDEX.test(url);

// The original address behind an archived copy, else the address itself.
function originalOf(url: string): string {
    const crawled = CC_INDEX.exec(url)?.[1];
    if (crawled) return decodeURIComponent(crawled);
    return (
        /^https?:\/\/web\.archive\.org\/web\/\d+[a-z_]*\/(.+)$/.exec(url)?.[1] ?? url
    );
}

// The page behind a record: an archived copy counts as the original page,
// and a default port (old captures carry ":80") is dropped.
export function pageOf(url: unknown): string {
    if (typeof url !== "string") return "";
    return originalOf(url)
        .replace(/^https?:\/\/(www\.)?/, "")
        .replace(/[?#].*$/, "")
        .replace(/^([^/]+):(80|443)(?=\/|$)/, "$1");
}
