import { AnswerFirst } from "./AnswerFirst";
import { Budget } from "./Budget";
import { Movers } from "./Movers";
import { PriceBoard } from "./PriceBoard";
import "../../tools.css";
import "../../trends/trends.css";
import "../prices.css";
import "./variations.css";

const DESIGN = [AnswerFirst, PriceBoard, Movers, Budget];

export function Variation({ design, menuOpen }: { design: number; menuOpen: boolean }) {
    const Page = DESIGN[design - 1] ?? AnswerFirst;
    return <Page menuOpen={menuOpen} />;
}
