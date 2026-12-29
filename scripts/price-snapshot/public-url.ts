import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

// The collector follows links that shops choose, so each URL is checked before
// it is asked for: http(s), no credentials, and a host whose every address is
// public. The name is resolved here and again by fetch, so a DNS answer that
// changes in between is not caught.

export class AddressRefused extends Error {
    constructor(url: URL, why: string) {
        const shown = `${url.protocol}//${url.host}`.replace(/`/g, "");
        super(`request not sent to \`${shown}\`: ${why}`);
        this.name = "AddressRefused";
    }
}

export type Resolve = (host: string) => Promise<string[]>;

export const resolveHost: Resolve = async (host) =>
    (await lookup(host, { all: true })).map((a) => a.address);

function blockList(family: "ipv4" | "ipv6", ranges: string[]): BlockList {
    const list = new BlockList();
    for (const range of ranges) {
        const [net, bits] = range.split("/") as [string, string];
        list.addSubnet(net, Number(bits), family);
    }
    return list;
}

// IANA special-purpose ranges: this network, private, shared, loopback,
// link-local, protocol, documentation, benchmarking, multicast and reserved.
const NOT_PUBLIC_V4 = blockList("ipv4", [
    "0.0.0.0/8",
    "10.0.0.0/8",
    "100.64.0.0/10",
    "127.0.0.0/8",
    "169.254.0.0/16",
    "172.16.0.0/12",
    "192.0.0.0/24",
    "192.0.2.0/24",
    "192.88.99.0/24",
    "192.168.0.0/16",
    "198.18.0.0/15",
    "198.51.100.0/24",
    "203.0.113.0/24",
    "224.0.0.0/4",
    "240.0.0.0/4",
]);

// Public IPv6 is 2000::/3 only. That leaves out loopback, link-local,
// unique-local, multicast, IPv4-mapped and NAT64 addresses. Inside it, the
// protocol, documentation and 6to4 ranges are not public hosts either.
const GLOBAL_V6 = blockList("ipv6", ["2000::/3"]);
const NOT_PUBLIC_V6 = blockList("ipv6", [
    "2001::/23",
    "2001:db8::/32",
    "2002::/16",
    "3fff::/20",
]);

export function isPublicAddress(address: string): boolean {
    const family = isIP(address);
    if (family === 4) return !NOT_PUBLIC_V4.check(address, "ipv4");
    if (family === 6)
        return (
            GLOBAL_V6.check(address, "ipv6") && !NOT_PUBLIC_V6.check(address, "ipv6")
        );
    return false;
}

// The part that needs no DNS. Returns the bare host.
export function assertWebUrl(url: string): string {
    const u = new URL(url);
    if (u.protocol !== "http:" && u.protocol !== "https:")
        throw new AddressRefused(u, "not http or https");
    if (u.username || u.password)
        throw new AddressRefused(u, "the URL carries credentials");
    const host = u.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
    if (host === "localhost" || host.endsWith(".localhost"))
        throw new AddressRefused(u, "not a public host");
    if (isIP(host) && !isPublicAddress(host))
        throw new AddressRefused(u, "not a public address");
    return host;
}

export async function assertPublicUrl(url: string, resolve: Resolve): Promise<void> {
    const host = assertWebUrl(url);
    if (isIP(host)) return;
    const addresses = await resolve(host);
    const bad = addresses.find((a) => !isPublicAddress(a));
    if (bad || !addresses.length)
        throw new AddressRefused(
            new URL(url),
            bad ? `resolves to ${bad}, not a public address` : "resolves to no address",
        );
}
