import { useCallback } from "react";
import {
    type LogoTheme,
    brandInitials,
    logoUrl,
    resolveBrand,
} from "../../../src/brands";
import { LOGO_TOKEN } from "../lib/logo-token";
import { useImage } from "../lib/use-image";


interface Props {
    // A registry id ("cubemars") or any dataset spelling ("CubeMars (T-Motor)").
    name: string;
    size?: number;
    theme?: LogoTheme;
    // True when the name is not printed beside the logo: the image then carries it.
    standalone?: boolean;
    className?: string;
}

// A company's mark in a small square tile: a self-hosted logo when we have one,
// else the provider's logo (logoUrl), else the company's initials, which
// also stand in for a wordmark below its `minSize`. Never shifts layout.
export function CompanyLogo({ name, size = 16, theme = "dark", standalone = false, className }: Props) {
    const brand = resolveBrand(name);
    const label = brand?.name ?? name;
    const light = brand?.tile === "light";
    const tooSmall = size < (brand?.minSize ?? 0);
    const src = tooSmall
        ? null
        : (brand?.logo ?? (brand?.domain ? logoUrl(brand.domain, size, LOGO_TOKEN, light ? "light" : theme) : null));
    const logo = useImage(src);
    const onError = logo?.onError;
    // A prerendered <img> can fail before hydration attaches onError, so check
    // its state once it is attached.
    const img = useCallback(
        (el: HTMLImageElement | null) => {
            if (el?.complete && el.naturalWidth === 0) onError?.();
        },
        [onError],
    );

    const box = { width: size, height: size };
    const cls = `company-logo${light ? " company-logo-light" : ""}${className ? ` ${className}` : ""}`;
    if (!logo) {
        return (
            <span
                className={`${cls} company-logo-mono`}
                style={{ ...box, fontSize: Math.max(7, Math.round(size * 0.5)) }}
                role={standalone ? "img" : undefined}
                aria-label={standalone ? label : undefined}
                aria-hidden={standalone ? undefined : true}
                title={standalone ? label : undefined}
            >
                {brand?.initials ?? brandInitials(label)}
            </span>
        );
    }
    return (
        <img
            ref={img}
            className={cls}
            {...logo}
            alt={standalone ? label : ""}
            title={standalone ? label : undefined}
            width={size}
            height={size}
            loading="lazy"
            decoding="async"
        />
    );
}
