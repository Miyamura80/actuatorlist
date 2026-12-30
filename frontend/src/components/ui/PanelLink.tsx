import type { ComponentProps } from "react";
import { isPlainClick } from "../../lib/click";

// A real link (for crawlers, new tabs and no JavaScript) whose plain click
// opens a side panel over the page instead.
export function PanelLink({ onOpen, ...rest }: ComponentProps<"a"> & { onOpen: () => void }) {
    return (
        <a
            {...rest}
            onClick={(e) => {
                if (!isPlainClick(e)) return;
                e.preventDefault();
                onOpen();
            }}
        />
    );
}
