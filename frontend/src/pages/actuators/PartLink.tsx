import type { ComponentProps } from "react";
import type { Actuator } from "../../types";

interface Props extends ComponentProps<"a"> {
    actuator: Actuator;
    onOpen: (a: Actuator) => void;
}

// A real link to the product page (for crawlers, new tabs and no JavaScript)
// whose plain click opens the spec sheet over the catalog instead.
export function PartLink({ actuator, onOpen, ...rest }: Props) {
    return (
        <a
            {...rest}
            href={`/actuators/${encodeURIComponent(actuator.id)}`}
            onClick={(e) => {
                if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onOpen(actuator);
            }}
        />
    );
}
