import type { ReactNode } from "react";
import "./projected.css";

// The tag on anything that has not happened yet.
export function ProjectedTag({ children = "Projected" }: { children?: ReactNode }) {
    return <span className="pj-tag">{children}</span>;
}
