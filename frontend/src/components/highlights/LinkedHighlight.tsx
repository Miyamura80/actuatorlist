import type { ReactNode } from "react";
import { Link } from "../../lib/router";
import { BrandGlyph } from "../BrandGlyph";

// A home page highlight from another page, under a heading that leads there.
export function LinkedHighlight({ to, title, sub, className = "", children }: {
    to: string;
    title: string;
    sub: ReactNode;
    className?: string;
    children: ReactNode;
}) {
    return (
        <section className={`hi-card hi-linked ${className}`.trimEnd()}>
            <Link to={to} className="hi-head">
                <BrandGlyph className="hi-tag" />
                <div>
                    <h3>{title}</h3>
                    <p>{sub}</p>
                </div>
                <span className="hi-go" aria-hidden="true">→</span>
            </Link>
            {children}
        </section>
    );
}
