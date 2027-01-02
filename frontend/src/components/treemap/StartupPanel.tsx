import type { ReactNode } from "react";
import { countryLabel } from "../../../../src/startups";
import { CompanyLogo } from "../CompanyLogo";
import { Drawer } from "../ui/Drawer";
import { XProfileLink } from "./XProfileLink";

// The side panel a treemap tile opens: the company's row, already unfolded.
export function StartupPanel({ startup, chip, raised, page, onClose, children }: {
    startup: { id: string; name: string; country: string; x?: string };
    chip: { label: string; color: string };
    raised: string;
    // The page whose row link the copy button shares.
    page: string;
    onClose: () => void;
    children: ReactNode;
}) {
    return (
        <Drawer
            id={startup.id}
            name={startup.name}
            chip={chip}
            maker={
                <>
                    <CompanyLogo name={startup.id} size={22} />
                    {countryLabel(startup.country)}
                    <XProfileLink name={startup.name} handle={startup.x} />
                </>
            }
            path={`${page}#${startup.id}`}
            onClose={onClose}
        >
            <p className="su-panel-raised">
                <span>Money raised</span>
                {raised}
            </p>
            {children}
        </Drawer>
    );
}
