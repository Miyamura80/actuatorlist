import { useEffect, useRef } from "react";
import type { HeaderMenu as Menu } from "../../../../src/public-navigation";
import { HeaderIcon } from "./HeaderIcon";

// A public header dropdown: one section per group. A menu with its own page
// (Supply chain) renders its label as a link, with the arrow as the toggle. Links that are not live
// yet (supply-chain preview only) render inert.
export function HeaderMenu({ menu, path, onNavigate }: {
    menu: Menu;
    path: string;
    onNavigate?: () => void;
}) {
    const ref = useRef<HTMLDetailsElement>(null);
    useEffect(() => {
        const close = (event: MouseEvent) => {
            const el = ref.current;
            if (el?.open && !el.contains(event.target as Node)) el.open = false;
        };
        document.addEventListener("click", close);
        return () => document.removeEventListener("click", close);
    }, []);
    const current = menu.groups.some((g) => g.links.some((l) => l.href === path));
    const name = <><HeaderIcon item={menu.id} />{menu.label}</>;
    const details = <details className="site-sub" data-menu={menu.id} ref={ref} onToggle={(event) => {
        // One dropdown open at a time.
        if (!event.currentTarget.open) return;
        for (const other of document.querySelectorAll<HTMLDetailsElement>(".site-sub[open]")) {
            if (other !== event.currentTarget) other.open = false;
        }
    }} onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
            event.stopPropagation();
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
        }
    }}>
        {menu.href
            ? <summary aria-label={`${menu.label} pages`} />
            : <summary className={current ? "is-current" : undefined}>{name}</summary>}
        <div className="site-sub-panel">
            {menu.groups.map((g) => <section key={g.label} data-group={g.icon}>
                <h3>{g.icon && <HeaderIcon item={g.icon} />}{g.label}</h3>
                <div className="site-sub-links">{g.links.map((l) => l.live
                    ? <a key={l.href} href={l.href} aria-current={path === l.href ? "page" : undefined}
                        onClick={() => { if (ref.current) ref.current.open = false; onNavigate?.(); }}>{l.flag ? <span aria-hidden="true">{l.flag}</span> : <HeaderIcon item={l.href} />}{l.label}</a>
                    : <span key={l.href} className="site-sub-soon" aria-disabled="true">{l.label}<small>soon</small></span>)}</div>
            </section>)}
        </div>
    </details>;
    if (!menu.href) return details;
    return <div className="site-split">
        <a href={menu.href} className={current ? "is-current" : undefined} aria-current={path === menu.href ? "page" : undefined}
            onClick={() => { if (ref.current) ref.current.open = false; onNavigate?.(); }}>{name}</a>
        {details}
    </div>;
}
