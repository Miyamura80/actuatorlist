import { brandInitials, makerOf, resolveBrand } from "@/brands";
import { esc } from "./head";

// The React CompanyLogo's markup for pages that stay plain HTML: the
// self-hosted mark, else the maker's initials. The logo provider needs a
// browser token, so it is never used here. `standalone` when the maker's name is
// not printed beside it.
export function companyLogoHtml(brand: string, size = 16, standalone = false): string {
    const entry = resolveBrand(makerOf(brand));
    const name = entry?.name ?? brand;
    const title = standalone ? ` title="${esc(name)}"` : "";
    const light = entry?.tile === "light" ? " company-logo-light" : "";
    if (entry?.logo && size >= (entry.minSize ?? 0))
        return `<img class="company-logo${light}" src="${esc(entry.logo)}" alt="${standalone ? esc(name) : ""}"${title} width="${size}" height="${size}" decoding="async">`;
    const text = entry?.initials ?? brandInitials(name);
    return `<span class="company-logo${light} company-logo-mono" style="width:${size}px;height:${size}px;font-size:${Math.max(7, Math.round(size * 0.5))}px"${standalone ? ` role="img" aria-label="${esc(name)}"${title}` : ' aria-hidden="true"'}>${esc(text)}</span>`;
}
