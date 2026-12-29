import { makerOf } from "../../../src/brands";
import { CompanyLogo } from "./CompanyLogo";

// A brand's favicon-sized mark beside its name, so a list of parts reads by
// maker at a glance. The mark is the company logo, or its initials without one.
export function BrandBadge({ brand, size = 16 }: { brand: string; size?: number }) {
    const maker = makerOf(brand);
    return (
        <span className="brand-badge" title={brand}>
            <CompanyLogo name={maker} size={size} />
            <span>{maker}</span>
        </span>
    );
}
