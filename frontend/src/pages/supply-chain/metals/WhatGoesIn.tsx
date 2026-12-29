import { METAL_CLASS_LABEL, METALS, type MetalId } from "../../../../../src/supply-chain/metals/elements";
import { humanoidElementMass } from "../../../../../src/supply-chain/metals/grades";
import { METAL_PHOTOS, PHOTO_LICENCES } from "../../../../../src/supply-chain/metals/photos";
import type { Sourced } from "../../../../../src/supply-chain/sourced";
import { FootnoteRef, SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { PriceLegend, PriceMark } from "./PriceTier";

// 1. What goes in: six element tiles (what each metal looks like and how
// pricey it is) and what one humanoid's magnets hold.

const grams = (s: Sourced<number>) =>
    s.range ? `${s.range[0]}-${s.range[1]} g` : `${s.value} g`;

export function WhatGoesIn({ element, onElement }: {
    element: MetalId;
    onElement: (id: MetalId) => void;
}) {
    const picked = METALS.find((m) => m.id === element) ?? METALS[0]!;
    // Robot joints run warm, so assume the high-temperature motor magnet; each
    // figure's tooltip says so.
    const mass = humanoidElementMass("sh");
    return <div className="mt-in">
        <div className="mt-tiles" role="group" aria-label="Element">
            {METALS.map((m) => <button key={m.id} type="button" data-element={m.id}
                className={`mt-tile mt-tile-${m.class}${m.id === element ? " is-on" : ""}`}
                aria-pressed={m.id === element} onClick={() => onElement(m.id)}>
                <img className="mt-photo" src={METAL_PHOTOS[m.id].path} alt={METAL_PHOTOS[m.id].alt}
                    width={360} height={360} decoding="async" />
                <span className="mt-tile-text">
                    <b>{m.symbol}</b>
                    <span>{m.name}</span>
                    <PriceMark metal={m.id} />
                </span>
            </button>)}
        </div>
        <div className="mt-under">
            <p className="mt-role" title={METAL_CLASS_LABEL[picked.class]}>
                <b>{picked.name}</b> · {picked.role}
                <FootnoteRef sources={picked.sources} asOf="2026" confidence="reported" />
            </p>
            <PriceLegend />
        </div>

        <dl className="mt-humanoid">
            <dt>Magnets in one humanoid</dt>
            {(["nd", "pr", "dy"] as const).map((k) => <dd key={k}>
                <span>{METALS.find((m) => m.id === k)!.symbol}</span>
                <SourcedValue value={mass[k]} format={grams} />
            </dd>)}
            <dd className="mt-more"><a href="/humanoids">Per joint, 21 robots</a></dd>
        </dl>
        <PhotoCredits />
    </div>;
}

// CC BY credit: author, licence, the change made and a link to each original.
function PhotoCredits() {
    const { author, authorUrl, licence } = METAL_PHOTOS.nd;
    return <p className="mt-credits">
        Photos: <a href={authorUrl}>{author}</a>, <a href={PHOTO_LICENCES[licence]}>{licence}</a>, cropped.
        Originals: {METALS.map((m, i) => <span key={m.id}>
            {i > 0 ? ", " : null}<a href={METAL_PHOTOS[m.id].sourceUrl} aria-label={`${m.name} photo original`}>{m.symbol}</a>
        </span>)}
    </p>;
}
