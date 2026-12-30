import { useCallback, useState } from "react";

// What an <img> needs while its picture can still be shown.
export interface LiveImage {
    src: string;
    onError: () => void;
}

// The picture at `src`, or null when there is none to show: no address, or
// this address failed. It is the address that fails, not the component, so
// the next picture always gets its own try.
export function useImage(src: string | null | undefined): LiveImage | null {
    const [failedSrc, setFailedSrc] = useState<string | null>(null);
    const onError = useCallback(() => setFailedSrc(src ?? null), [src]);
    return src && src !== failedSrc ? { src, onError } : null;
}
