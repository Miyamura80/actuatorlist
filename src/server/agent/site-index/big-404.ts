// The large 404 above the index on a missing page. The zero is the actuator
// mark from the site header (frontend/src/components/BrandMark.tsx), drawn at
// the same size, and its shaft makes one turn when the page loads.

const at = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return [r * Math.cos(a), r * Math.sin(a)].map((n) => +n.toFixed(1));
};

const slots = Array.from({ length: 12 }, (_, i) => {
    const [x, y] = at(30, i * 30);
    const [x2, y2] = at(40, i * 30);
    return `M${x} ${y}L${x2} ${y2}`;
}).join("");

const bolts = [45, 135, 225, 315]
    .map((deg) => {
        const [x, y] = at(39, deg);
        return `<circle cx="${x}" cy="${y}" r="3"/>`;
    })
    .join("");

const FOUR = "M60 97V10L14 70H82";

export const BIG_404 = `<svg class="si-404" viewBox="0 0 282 100" aria-hidden="true" focusable="false"><path class="si-four" d="${FOUR}"/><path class="si-four" d="${FOUR}" transform="translate(200)"/><g class="si-zero" transform="translate(143 50)"><circle r="47" stroke-width="2.5"/><circle r="41" stroke-width="1.5"/><circle r="29" stroke-width="1.5"/><path d="${slots}"/>${bolts}<g class="si-shaft"><circle r="13" stroke-width="2.5"/><path class="si-solid" d="M-5-5H5V5H-5Z"/><path d="M24-16A30 30 0 0 1 28 5"/><path class="si-solid" d="M28 5L24-1H32Z"/></g></g></svg>`;
