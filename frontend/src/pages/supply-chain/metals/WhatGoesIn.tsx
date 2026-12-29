import { METAL_CLASS_LABEL, METALS, type MetalId } from "../../../../../src/supply-chain/metals/elements";
import { METAL_PHOTOS, PHOTO_LICENCES } from "../../../../../src/supply-chain/metals/photos";
import { FootnoteRef } from "../../../components/supply-chain/SourcedValue";
import { MassKey, MassMark, PriceKey, PriceMark } from "./TileMarks";

// 1. What goes in: six element tiles, each with what the metal looks like, how
// pricey it is and how much of it one humanoid holds.

export function WhatGoesIn({ element, onElement }: {
    element: MetalId;
    onElement: (id: MetalId) => void;
}) {
    const picked = METALS.find((m) => m.id === element) ?? METALS[0]!;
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
                    <MassMark metal={m.id} />
                </span>
            </button>)}
        </div>
        <p className="mt-role" title={METAL_CLASS_LABEL[picked.class]}>
            <b>{picked.name}</b> · {picked.role}
            <FootnoteRef sources={picked.sources} asOf="2026" confidence="reported" />
        </p>
        <div className="mt-keys">
            <PriceKey />
            <MassKey />
            <a href="/humanoids">Per joint, by robot</a>
        </div>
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
