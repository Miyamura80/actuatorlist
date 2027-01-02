import { CNC_LEDE, CNC_PATH, CNC_TITLE } from "../../../../../src/supply-chain/cnc";
import { PublicFooter } from "../../../components/PublicFooter";
import { PublicHeader } from "../../../components/PublicHeader";
import { DemandChart } from "./DemandChart";
import { MakersChart, ShareTable } from "./Makers";
import { SourceList } from "./refs";
import "../../tools.css";
import "./cnc.css";

// /sc/cnc: CNC machine demand by year, who makes the machines, and how much of
// each maker's revenue they bring in.
export function Cnc({ menuOpen = false }: { menuOpen?: boolean }) {
    return <div className="tool-page cnc-page">
        <PublicHeader path={CNC_PATH} initialOpen={menuOpen} />
        <main className="tool-main">
            <header className="tool-head">
                <p className="tool-kicker">Supply chain</p>
                <h1>{CNC_TITLE}</h1>
                <p className="tool-lede">{CNC_LEDE}</p>
            </header>
            <DemandChart />
            <MakersChart />
            <ShareTable />
            <SourceList />
        </main>
        <PublicFooter />
    </div>;
}
