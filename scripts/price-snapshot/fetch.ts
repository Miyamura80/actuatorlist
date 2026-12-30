import { siteOf } from "../parallel";
import {
    AddressRefused,
    type Resolve,
    assertPublicUrl,
    assertWebUrl,
    resolveHost,
} from "./public-url";
import { type Robots, parseRobots } from "./robots";

// Polite HTTP: a User-Agent naming the bot and its repo, robots.txt checked per
// origin (one that fails with a 5xx or cannot be reached means "do not ask",
// a 4xx means "allow", as RFC 9309 says; its redirects are followed), one
// request per site at a time with a minimum delay between them, and a timeout.
// Page redirects are followed by hand, so each hop gets its own robots.txt
// check and delay. Every request, redirect hops and robots.txt included, goes to
// a public http(s) host only (public-url.ts).
//
// HTTP 429 is retried at most MAX_RETRIES times, after the wait the site asks
// for in Retry-After or a growing default. When that fails, when the wait is
// too long, or when the 429 is a bot challenge (a refusal, never retried), the
// site is left alone for the rest of the run.

export const USER_AGENT =
    "actuatorlist-price-bot/1.0 (+https://github.com/miyamura80/actuatorlist)";

export class RobotsDenied extends Error {
    constructor(url: string) {
        super(`robots.txt disallows ${url}`);
        this.name = "RobotsDenied";
    }
}

// robots.txt itself could not be read, so the page is not asked for. Kept
// apart from a rule that disallows the page: this one can pass by next week.
export class RobotsUnreachable extends RobotsDenied {
    constructor(origin: string, why: string) {
        super(origin);
        this.message = `robots.txt could not be read (${why})`;
        this.name = "RobotsUnreachable";
    }
}

// Why a 429 ends the reading of a site. A bot challenge is a refusal, not a
// limit that passes.
interface Stop {
    why: string;
    challenge: boolean;
}

export class RateLimited extends Error {
    readonly challenge: boolean;
    constructor(stop: Stop) {
        super(`HTTP 429 (${stop.why})`);
        this.name = "RateLimited";
        this.challenge = stop.challenge;
    }
}

type FetchImpl = (url: string, init?: RequestInit) => Promise<Response>;

export interface FetcherOptions {
    delayMs?: number;
    timeoutMs?: number;
    fetchImpl?: FetchImpl;
    // Addresses of a host name, for the public-host check.
    resolve?: Resolve;
    sleep?: (ms: number) => Promise<void>;
}

const MAX_REDIRECTS = 5;
const MAX_RETRIES = 2;
// Wait before the first retry when the site names none; doubles each time.
const DEFAULT_WAIT_MS = 60_000;
const MAX_WAIT_MS = 5 * 60_000;
// All 429 waits of one run, so many limited sites cannot use up the
// workflow's 90 minutes.
const WAIT_BUDGET_MS = 30 * 60_000;

// Retry-After as milliseconds from now: seconds or an HTTP date.
export function retryAfterMs(header: string | null, now = Date.now()): number | null {
    const v = header?.trim();
    if (!v) return null;
    if (/^\d+$/.test(v)) return Number(v) * 1000;
    const at = Date.parse(v);
    return Number.isNaN(at) ? null : Math.max(0, at - now);
}

const isRedirect = (res: Response) => res.status >= 300 && res.status < 400;

export class PoliteFetcher {
    private robots = new Map<string, Promise<Robots>>();
    private nextAt = new Map<string, number>();
    // Delay per site, where robots.txt asks for more than delayMs.
    private crawlDelay = new Map<string, number>();
    // Sites that kept answering 429, and why they are not asked again.
    private limited = new Map<string, Stop>();
    // The last request queued per site; settles when the site is free again.
    private busy = new Map<string, Promise<unknown>>();
    private waitBudgetMs = WAIT_BUDGET_MS;
    private readonly delayMs: number;
    private readonly timeoutMs: number;
    private readonly fetchImpl: FetchImpl;
    private readonly resolve: Resolve;
    private readonly sleep: (ms: number) => Promise<void>;

    constructor(opts: FetcherOptions = {}) {
        this.delayMs = opts.delayMs ?? 5000;
        this.timeoutMs = opts.timeoutMs ?? 20000;
        this.fetchImpl = opts.fetchImpl ?? ((u, i) => fetch(u, i));
        this.resolve = opts.resolve ?? resolveHost;
        this.sleep = opts.sleep ?? ((ms) => new Promise((r) => setTimeout(r, ms)));
    }

    // One request, after the ones already queued for its site. A site's turn
    // includes its 429 waits: when two targets lead to one site (a redirect),
    // the second does not ask while the first is backing off.
    private raw(url: string, accept: string): Promise<Response> {
        const site = siteOf(url);
        const ask = () => this.ask(site, url, accept);
        const turn = (this.busy.get(site) ?? Promise.resolve()).then(ask, ask);
        this.busy.set(site, turn);
        return turn;
    }

    // The request itself, with the 429 rules above. Throws RateLimited instead
    // of returning a 429.
    private async ask(site: string, url: string, accept: string): Promise<Response> {
        const earlier = this.limited.get(site);
        if (earlier)
            throw new RateLimited({
                ...earlier,
                why: `${earlier.why}; not asked again this run`,
            });
        for (let retry = 0; ; retry++) {
            const res = await this.paced(url, accept);
            if (res.status !== 429) return res;
            await res.body?.cancel();
            const asked = retryAfterMs(res.headers.get("retry-after"));
            const wait = asked ?? DEFAULT_WAIT_MS * 2 ** retry;
            const stop = this.stopReason(res, retry, wait, asked !== null);
            if (stop) {
                this.limited.set(site, stop);
                throw new RateLimited(stop);
            }
            this.waitBudgetMs -= wait;
            await this.sleep(wait);
        }
    }

    // Why a 429 is not retried, or null to wait and retry.
    private stopReason(
        res: Response,
        retry: number,
        wait: number,
        asked: boolean,
    ): Stop | null {
        if (res.headers.get("cf-mitigated") === "challenge")
            return { why: "bot challenge", challenge: true };
        const limited = (why: string): Stop => ({ why, challenge: false });
        const retries = `${retry} ${retry === 1 ? "retry" : "retries"}`;
        const seconds = Math.round(wait / 1000);
        const header = asked ? `Retry-After ${seconds} s` : "no Retry-After";
        if (retry >= MAX_RETRIES)
            return limited(`rate limited after ${retries}, ${header}`);
        if (wait > MAX_WAIT_MS)
            return limited(`rate limited, ${header} is too long to wait`);
        if (wait > this.waitBudgetMs)
            return limited(`rate limited after ${retries}, run's wait budget used up`);
        return null;
    }

    private async paced(url: string, accept: string): Promise<Response> {
        const site = siteOf(url);
        // Claim the slot before sleeping, so callers that wait at the same
        // time get successive slots instead of firing together.
        const now = Date.now();
        const start = Math.max(this.nextAt.get(site) ?? 0, now);
        this.nextAt.set(site, start + (this.crawlDelay.get(site) ?? this.delayMs));
        if (start > now) await this.sleep(start - now);
        await assertPublicUrl(url, this.resolve);
        return this.fetchImpl(url, {
            headers: { "user-agent": USER_AGENT, accept },
            redirect: "manual",
            signal: AbortSignal.timeout(this.timeoutMs),
        });
    }

    robotsFor(origin: string): Promise<Robots> {
        let r = this.robots.get(origin);
        if (!r) {
            r = this.readRobots(origin);
            this.robots.set(origin, r);
        }
        return r;
    }

    private async readRobots(origin: string): Promise<Robots> {
        let url = `${origin}/robots.txt`;
        for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
            const res = await this.robotsHop(origin, url);
            const location = res.headers.get("location");
            if (isRedirect(res) && location) {
                url = new URL(location, url).toString();
                continue;
            }
            if (res.status >= 500)
                throw new RobotsUnreachable(origin, `HTTP ${res.status}`);
            return parseRobots(res.ok ? await res.text() : "", USER_AGENT);
        }
        // RFC 9309: more than five redirects counts as "no robots.txt".
        return parseRobots("", USER_AGENT);
    }

    private async robotsHop(origin: string, url: string): Promise<Response> {
        try {
            return await this.raw(url, "text/plain");
        } catch (e) {
            if (e instanceof RateLimited || e instanceof AddressRefused) throw e;
            throw new RobotsUnreachable(origin, String(e));
        }
    }

    async get(url: string, accept = "text/html,application/json"): Promise<Response> {
        let current = url;
        for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
            const res = await this.once(current, accept);
            const location = res.headers.get("location");
            if (!isRedirect(res) || !location) return res;
            current = new URL(location, current).toString();
        }
        throw new Error(`more than ${MAX_REDIRECTS} redirects from ${url}`);
    }

    private async once(url: string, accept: string): Promise<Response> {
        // Before robots.txt, which is asked for at the origin alone.
        assertWebUrl(url);
        const u = new URL(url);
        const robots = await this.robotsFor(u.origin);
        if (!robots.allowed(u.pathname + u.search)) throw new RobotsDenied(url);
        const site = siteOf(url);
        const delay = robots.crawlDelayMs ?? 0;
        if (delay > (this.crawlDelay.get(site) ?? this.delayMs)) {
            // Applies from the robots.txt request just made, and to retries.
            this.crawlDelay.set(site, delay);
            this.nextAt.set(
                site,
                Math.max(this.nextAt.get(site) ?? 0, Date.now() + delay),
            );
        }
        return this.raw(url, accept);
    }
}
