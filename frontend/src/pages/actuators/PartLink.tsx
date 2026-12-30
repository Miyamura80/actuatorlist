import type { ComponentProps } from "react";
import { PanelLink } from "../../components/ui/PanelLink";
import type { Actuator } from "../../types";

interface Props extends ComponentProps<"a"> {
    actuator: Actuator;
    onOpen: (a: Actuator) => void;
}

// The product page, or the spec sheet over the catalog on a plain click.
export function PartLink({ actuator, onOpen, ...rest }: Props) {
    return <PanelLink {...rest} href={`/actuators/${encodeURIComponent(actuator.id)}`} onOpen={() => onOpen(actuator)} />;
}
