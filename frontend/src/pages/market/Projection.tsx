import { ProjectionChart } from "../../components/market/ProjectionChart";
import { type MarketChart, exactCount, exactUsd, formatCount, formatUsd } from "../../../../src/market";
import { Refs } from "./sources";

// A published forecast chart in its own unit.
export function Projection({ chart }: { chart: MarketChart }) {
    const usd = chart.unit === "USD";
    return (
        <ProjectionChart
            title={chart.title}
            note={chart.note}
            series={chart.series}
            log={chart.log}
            start={chart.start}
            format={usd ? formatUsd : formatCount}
            formatExact={usd ? exactUsd : exactCount}
            renderSources={(s) => <Refs ids={s.sources} />}
        />
    );
}
