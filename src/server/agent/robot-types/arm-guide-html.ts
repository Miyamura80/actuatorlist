import { makerOf } from "@/brands";
import type { Actuator } from "@/catalog";
import { ARM_TORQUE_PATH, PRESETS, armToQuery } from "@/engineering/arm-torque";
import { actuatorPath } from "../catalog-md";
import { foldQuestions, foldSections, markdownToHtml } from "../html/body";
import { companyLogoHtml } from "../html/company-logo";
import { esc } from "../html/head";
import { num, usd } from "../md";
import ARM_CSS from "./arm-guide.css" with { type: "text" };
import { type ArmJoint, armJointLists, motorType, ratedServos } from "./arm-picks";

// The robot arm guide as a page: the arm render with its joints numbered, a
// switch between three arm sizes that changes every load and pick (radio
// buttons and CSS, so it works without scripts), then the longer text folded.

// Where each pitch joint sits in robot-arm.webp (1070 x 602), and its label.
const POSTER = { src: "/posters/robot-arm.webp", w: 1070, h: 602 };
const CROP = { x: 190, y: 0, w: 600, h: 560 };
const SPOTS = [
    { x: 446, y: 427, bx: 640, by: 427 },
    { x: 323, y: 220, bx: 236, by: 330 },
    { x: 516, y: 131, bx: 420, by: 48 },
] as const;

const nm = (v: number | null) => num(v, "N·m", 1);

const figure = (arms: ArmJoint[][]) => {
    const spots = SPOTS.map((s, i) => {
        const name = arms[0]?.[i]?.name ?? "";
        const loads = arms
            .map(
                (joints, a) =>
                    `<tspan class="ag-on-${a}">${nm(joints[i]?.torqueNm ?? null)}</tspan>`,
            )
            .join("");
        return `<path class="ag-lead" d="M${s.bx} ${s.by}L${s.x} ${s.y}"/><circle class="ag-dot" cx="${s.x}" cy="${s.y}" r="5"/><circle class="ag-ball" cx="${s.bx}" cy="${s.by}" r="20"/><text class="ag-n" x="${s.bx}" y="${s.by + 7}">${i + 1}</text><text class="ag-lab" x="${s.bx + (i === 1 ? 0 : 30)}" y="${s.by + (i === 1 ? 44 : -4)}" ${i === 1 ? 'text-anchor="middle"' : ""}>${name}</text><text class="ag-val" x="${s.bx + (i === 1 ? 0 : 30)}" y="${s.by + (i === 1 ? 68 : 20)}" ${i === 1 ? 'text-anchor="middle"' : ""}>${loads}</text>`;
    }).join("");
    return `<svg class="ag-fig" viewBox="${CROP.x} ${CROP.y} ${CROP.w} ${CROP.h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Robot arm with its shoulder, elbow and wrist joints numbered"><image href="${POSTER.src}" width="${POSTER.w}" height="${POSTER.h}"/>${spots}</svg>`;
};

const thumb = (a: Actuator) =>
    a.image_url
        ? `<img src="${esc(a.image_url)}" alt="" width="56" height="56" loading="lazy" decoding="async">`
        : '<svg class="ag-nophoto" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="16"/><path d="M45 45h10v10H45z"/></svg>';

function jointRow(j: ArmJoint, i: number): string {
    const top = j.cheapest;
    const pick = top
        ? `<a class="ag-pick" href="${actuatorPath(top.id)}">${thumb(top)}<span><small>${esc(makerOf(top.brand))} · ${usd(top.price_usd)}</small>${esc(top.name)}</span></a>`
        : '<span class="ag-none">No priced part is rated this high</span>';
    return `<li><span class="ag-num">${i + 1}</span><span class="ag-joint">${j.name}<small>${top ? motorType(top) : "Industrial joint"}</small></span><b>${nm(j.torqueNm)}</b>${pick}</li>`;
}

// Every rated bar in one joint shares a scale; the tick is the joint's load.
function partRow(a: Actuator, need: number, max: number): string {
    const pct = (v: number) => `${((v / max) * 100).toFixed(1)}%`;
    return `<li><a href="${actuatorPath(a.id)}">${thumb(a)}<span class="ag-part"><small>${companyLogoHtml(a.brand)}${esc(makerOf(a.brand))}</small>${esc(a.name)}</span><span class="ag-gauge" aria-hidden="true"><i style="width:${pct(a.rated_torque_nm ?? 0)}"></i><u style="left:${pct(need)}"></u></span><span class="ag-spec"><small>Rated</small>${nm(a.rated_torque_nm)}</span><span class="ag-spec"><small>Mass</small>${num(a.weight_g, "g", 0)}</span><span class="ag-spec"><small>Price</small>${usd(a.price_usd)}</span></a></li>`;
}

function picks(joints: ArmJoint[]): string {
    return joints
        .map((j, i) => {
            const max = Math.max(...j.rows.map((a) => a.rated_torque_nm ?? 0)) * 1.05;
            const body = j.rows.length
                ? `<ol class="ag-parts">${j.rows.map((a) => partRow(a, j.torqueNm, max)).join("")}</ol>`
                : '<p class="ag-none">No complete joint in the catalog with a public price is rated for this load. Shorten the arm, add a counterweight, or ask industrial makers for a quote.</p>';
            return `<section class="ag-jointpicks"><h3><span class="ag-num">${i + 1}</span>${j.name}<b>${nm(j.torqueNm)}</b></h3>${body}</section>`;
        })
        .join("");
}

const TYPES = [
    {
        name: "Smart servo",
        range: "Up to about 1.5 N·m",
        use: "Wrists, grippers and very short, light arms",
        art: '<path d="M22 40h76v52H22zM10 48h12v10H10zM98 48h12v10H98zM22 54h76"/><circle cx="46" cy="28" r="12"/><circle cx="46" cy="28" r="4"/><path d="M46 24l42-8a5 5 0 0 1 2 10l-42 6"/><path d="M34 70h30M34 80h20"/>',
    },
    {
        name: "BLDC joint",
        range: "Above 1.5 N·m",
        use: "Shoulders, elbows and arms that carry payload",
        art: '<circle cx="60" cy="56" r="44"/><circle cx="60" cy="56" r="34"/><circle cx="60" cy="56" r="12"/><path class="ag-fill" d="M54 50h12v12H54z"/><path d="M60 12v10M60 90v10M16 56h10M94 56h10M29 25l7 7M84 80l7 7M91 25l-7 7M36 80l-7 7"/><circle cx="60" cy="34" r="8"/><circle cx="41" cy="67" r="8"/><circle cx="79" cy="67" r="8"/>',
    },
    {
        name: "Geared stepper",
        range: "Slow, known load",
        use: "Low-cost arms that can carry the extra weight",
        art: '<path d="M14 26h34v60H14zM48 32h36v48H48zM84 42h8v28h-8zM92 50h20v12H92z"/><path d="M22 26v60M40 26v60M60 32v48M72 32v48"/>',
    },
] as const;

const types = () =>
    `<ul class="ag-types">${TYPES.map((t) => `<li><svg viewBox="0 0 120 112" aria-hidden="true">${t.art}</svg><h3>${t.name}</h3><b>${t.range}</b><p>${t.use}</p></li>`).join("")}</ul>`;

function servoBars(): string {
    const rows = ratedServos();
    return `<ol class="ag-bars">${rows
        .map(
            ({ a, rated, stall, share }) =>
                `<li><a href="${actuatorPath(a.id)}">${esc(a.name)}</a><span class="ag-bar" role="img" aria-label="Rated ${nm(rated)} of ${nm(stall)} stall"><i style="width:${share}%"></i></span><span class="ag-barval"><b>${nm(rated)}</b> of ${nm(stall)}</span></li>`,
        )
        .join("")}</ol>`;
}

// Sections the visuals replace; the .md twin keeps them as tables.
const DRAWN = [
    /^## How much torque/,
    /^## Motors for each joint/,
    /^## Why a servo's headline/,
];

export function armGuideHtml(md: string, unrated: number): string {
    const [head = "", ...sections] = md.split(/\n(?=## )/);
    const h1 = head.split("\n")[0]?.replace(/^# /, "") ?? "";
    const arms = PRESETS.map(({ arm }) => armJointLists(arm));
    const rest = sections.filter((s) => !DRAWN.some((re) => re.test(s)));
    const each = (render: (joints: ArmJoint[]) => string) =>
        arms.map((j, a) => `<div class="ag-on-${a}">${render(j)}</div>`).join("");
    return `<style>${ARM_CSS}</style><div class="ag">
<p class="ag-eyebrow">Guide · shoulder to wrist</p>
<h1>${esc(h1)}</h1>
<p class="ag-lede">Start from the torque each joint has to hold. Pick an arm size to see the load, the motor type and the parts rated for it.</p>
<fieldset class="ag-switch"><legend class="ag-sr">Arm size</legend>${PRESETS.map(({ label, arm }, a) => `<label><input type="radio" name="ag-arm" id="ag-arm-${a}"${a === 0 ? " checked" : ""}><span>${esc(label.split(",")[0] ?? label)}<small>${num(arm.payload, "kg")}, ${arm.links.reduce((s, l) => s + l.length, 0).toFixed(2)} m</small></span></label>`).join("")}</fieldset>
<div class="ag-hero"><div class="ag-pic">${figure(arms)}</div><div class="ag-bill"><p class="ag-cap">Holding torque and cheapest rated part</p>${each((joints) => `<ol>${joints.map(jointRow).join("")}</ol>`)}
<div>${PRESETS.map(({ arm }, a) => `<div class="ag-on-${a}"><a class="ag-cta" href="${esc(`${ARM_TORQUE_PATH}${armToQuery(arm)}`)}">Size your own arm →</a></div>`).join("")}</div></div></div>
<p class="ag-note">Example arms held straight out. Moving the arm, friction and a safety margin add to these loads.</p>
<h2>Which type of motor</h2>
${types()}
<h2>Parts for each joint</h2>
<p class="ag-note">The lightest complete joint from each brand whose rated torque covers the load, in production, with a public price. Bar: rated torque. Line: what the joint needs.</p>
${each(picks)}
<h2>A servo's headline torque is not its working torque</h2>
<p class="ag-note">Listings lead with stall torque, where the motor stops turning. The filled part is what each servo is rated to work at. Another ${unrated} in the catalog publish no rated torque.</p>
${servoBars()}
<h2>Before you buy</h2>
<div class="ag-folds">${foldQuestions(foldSections(markdownToHtml(rest.join("\n"))))}</div>
</div>`;
}
