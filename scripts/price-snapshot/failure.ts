import { RateLimited, RobotsDenied, RobotsUnreachable } from "./fetch";
import { AddressRefused } from "./public-url";

// Why a page gave no price. The cause is set where the failure happens, never
// read back out of the message, so rewording a reason cannot move it to
// another row of the report.

export const CAUSE_LABEL = {
    unsafe: "Unsafe address (request not sent)",
    refused: "Refused by the site (do not work around)",
    option: "Pinned option not readable (check the page by hand)",
    limited: "Rate limited (may pass next week)",
    dead: "Dead link (fix product_url)",
    "no-price": "Page read, no price found",
    currency: "Price found, not convertible to USD",
    "no-capture": "No archived copy to read",
    network: "Site or network error",
} as const;
export type FailureCause = keyof typeof CAUSE_LABEL;

export interface Failure {
    kind: "failure";
    cause: FailureCause;
    reason: string;
}

export const failure = (cause: FailureCause, reason: string): Failure => ({
    kind: "failure",
    cause,
    reason,
});

// What a bad status means; `gone` is the cause of a 404 or 410, which is a
// dead product link on a shop and a missing copy in an archive.
export function statusCause(status: number, gone: FailureCause): FailureCause {
    if (status === 401 || status === 403) return "refused";
    return status === 404 || status === 410 ? gone : "network";
}

// A bad answer with a known cause, thrown past the code that cannot use it.
export class ReadFailed extends Error {
    readonly failure: Failure;
    constructor(cause: FailureCause, reason: string) {
        super(reason);
        this.name = "ReadFailed";
        this.failure = failure(cause, reason);
    }
}

export function failureOf(e: unknown): Failure {
    if (e instanceof ReadFailed) return e.failure;
    if (e instanceof AddressRefused) return failure("unsafe", e.message);
    if (e instanceof RateLimited)
        return failure(e.challenge ? "refused" : "limited", e.message);
    // Before RobotsDenied, which it extends.
    if (e instanceof RobotsUnreachable) return failure("network", e.message);
    if (e instanceof RobotsDenied)
        return failure("refused", "robots.txt disallows the page");
    return failure("network", String(e));
}
