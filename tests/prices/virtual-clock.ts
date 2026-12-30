import { setSystemTime } from "bun:test";

// Time that moves only when every task is asleep, so the collector's real
// delays (seconds to minutes) can be checked in milliseconds.
export function virtualClock(start = Date.parse("2026-12-28T05:17:00Z")) {
    let now = start;
    const sleepers: { at: number; wake: () => void }[] = [];
    const sleep = (ms: number) =>
        new Promise<void>((wake) => {
            sleepers.push({ at: now + ms, wake });
        });

    // Runs `work` to its end, waking one sleeper at a time, earliest first.
    async function run<T>(work: () => Promise<T>): Promise<T> {
        setSystemTime(new Date(now));
        let done = false;
        const result = work().finally(() => {
            done = true;
        });
        // Reported by the await below; until then it is not unhandled.
        result.catch(() => {});
        try {
            while (!done) {
                // Let everything that is not asleep run first.
                for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
                sleepers.sort((a, b) => a.at - b.at);
                const next = sleepers.shift();
                if (!next) continue;
                now = Math.max(now, next.at);
                setSystemTime(new Date(now));
                next.wake();
            }
            return await result;
        } finally {
            setSystemTime();
        }
    }
    return { sleep, run, elapsed: () => now - start };
}
