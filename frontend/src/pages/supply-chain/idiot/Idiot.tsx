import { useEffect } from "react";
import { BOM_PATH } from "../../../../../src/supply-chain/bom/path";
import {
    BANDS,
    BAND_LABEL,
    CAR_MOTOR,
    IDIOT_PATH,
    JOINTS,
    MAGNET_MIX,
    METAL_2004,
    carMotorMetal,
} from "../../../../../src/supply-chain/idiot";
import { idiotText } from "../../../../../src/supply-chain/bom/format";
import { MANUFACTURING_PATH } from "../../../../../src/supply-chain/processes/path";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { FootnotesProvider } from "../../../components/supply-chain/footnotes";
import { SourcedValue } from "../../../components/supply-chain/SourcedValue";
import { SourcesSection } from "../../../components/supply-chain/SourcesSection";
import { Fold } from "../../../components/ui/Fold";
import { Chain } from "./Chain";
import { Cup } from "./Cup";
import { Cuts } from "./Cuts";
import { Parts } from "./Parts";
import { Story } from "./Story";
import { dollars } from "../../../../../src/supply-chain/idiot/text";
import "../../tools.css";
import "../../../components/supply-chain/supply-chain.css";
import "./idiot.css";

const TITLE = "The idiot index";

// The opening pictures as a table.
function Numbers() {
    return <Fold title="The numbers as a table">
        <div className="ix-scroll"><table className="ix-table">
            <thead><tr><th scope="col">US$ per joint</th>{JOINTS.map((j) => <th scope="col" key={j.slug}>{j.label}</th>)}</tr></thead>
            <tbody>
                <tr><th scope="row">Price</th>{JOINTS.map((j) => <td key={j.slug}><SourcedValue value={j.price} format={(v) => dollars(v.value)} /></td>)}</tr>
                <tr><th scope="row">Idiot index</th>{JOINTS.map((j) => <td key={j.slug}>~{idiotText(j.index)}</td>)}</tr>
                {BANDS.map((b) => <tr key={b}><th scope="row">{BAND_LABEL[b]}</th>
                    {JOINTS.map((j) => <td key={j.slug}>{b === "profit" && !j.profitKnown ? "Not public" : dollars(j.bands[b], true)}
                        {b === "lost" ? <small> {dollars(j.lostRange[0])} to {dollars(j.lostRange[1])}</small> : null}</td>)}
                </tr>)}
                <tr><th scope="row">How it was priced</th>{JOINTS.map((j) => <td key={j.slug}><small>{j.volume}</small></td>)}</tr>
            </tbody>
        </table></div>
    </Fold>;
}

function Method() {
    const m = METAL_2004;
    return <Fold title="How we worked it out">
        <ul className="ix-method">
            <li><b>Index</b> Price divided by the raw metal in the joint, the same sums as the <a href={BOM_PATH}>bill of materials</a>. Metal is at September 2026 prices.</li>
            <li><b>Metal cut away</b> For each part: its metal, times lost share, divided by the share kept. Loss rates are the ones under "Metal lost at other steps". Copper wire, boards, forged bearing rings, screws and pressed gears have no published rate, so they count as zero. We count the lost metal at full price, though some is sold as scrap.</li>
            <li><b>Profit</b> Price times the maker's published gross margin, where a maker is known or a typical one stands in.</li>
            <li><b>Chips and connectors</b> Distributor prices for the parts we can name. Real work, with almost no metal in it.</li>
            <li><b>Nobody publishes this</b> What is left over. It is not a measure of waste.</li>
            <li><b>Toyota Prius motor</b> <SourcedValue value={CAR_MOTOR.price} format={(v) => dollars(v.value)} /> over {dollars(carMotorMetal(), true)} of metal, our sum:{" "}
                <SourcedValue value={CAR_MOTOR.steelLb} /> of steel at <SourcedValue value={m.steel} format={(v) => `$${v.value.toFixed(2)}/lb`} />,{" "}
                <SourcedValue value={CAR_MOTOR.copperLb} /> of copper at <SourcedValue value={m.copper} format={(v) => `$${v.value.toFixed(2)}/lb`} />,{" "}
                <SourcedValue value={CAR_MOTOR.housingLb} /> of aluminium at <SourcedValue value={m.aluminium} format={(v) => `$${v.value.toFixed(2)}/lb`} />,{" "}
                and <SourcedValue value={CAR_MOTOR.magnetLb} /> of magnet. The magnet mix, <SourcedValue value={MAGNET_MIX.neodymium} /> neodymium, comes from a later car motor study. Motor steel is priced as plain bar, which is too cheap, so the true index is likely lower.</li>
        </ul>
    </Fold>;
}

// /idiot: price over metal across the whole actuator chain, and how much of
// the gap is waste.
export function Idiot({ menuOpen = false }: { menuOpen?: boolean }) {
    useEffect(() => {
        const prev = document.title;
        document.title = TITLE;
        return () => { document.title = prev; };
    }, []);
    return <div className="tool-page ix-page">
        <PublicHeader path={IDIOT_PATH} initialOpen={menuOpen} />
        <FootnotesProvider>
            <main className="tool-main">
                <Story />
                <Parts />
                <Cup />
                <Chain />
                <Cuts />
                <section className="ix-section ix-folds" aria-label="Numbers and method">
                    <Numbers />
                    <Method />
                    <p className="ix-more">
                        <a href={BOM_PATH}>What is inside each joint</a>
                        <a href={MANUFACTURING_PATH}>How the parts are made</a>
                        <a href={`${IDIOT_PATH}.md`}>Read as text</a>
                    </p>
                </section>
                <SourcesSection />
            </main>
        </FootnotesProvider>
        <PublicFooter />
    </div>;
}
