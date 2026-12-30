import { MarketSchema, marketView } from "@/api/market";
import { z } from "zod";
import { defineTool } from "../tool";

// /market over MCP: sizes, forecasts and our joint demand estimate.

const getMarket = defineTool({
    name: "get_market",
    title: "Get the robot actuator market",
    description:
        "The actuator market for AI robotics (robot arms, humanoids, quadrupeds) and where it is heading, from /market: humanoid shipment growth year on year per publisher, published sizes at each scope (all actuators, robotics and automation, humanoid actuators), forecasts per publisher that are never blended (humanoid actuator sales, humanoid shipments from Goldman Sachs, Bank of America, IDC, Smart Analytics Global and Yole Group, IFR industrial robot installations), our bottom-up estimate of the actuators and dollars each published humanoid count needs next to factory robots, our estimate of robot joints shipped and their dollar value by drive type and robot type for 2025 and for each 2030 forecast, robot arms against humanoids in each of them, and 2025 factory robots by region and industry. Every figure names its sources; estimated_by_us marks what we computed.",
    input: z.object({}),
    output: MarketSchema,
    run: () => marketView(),
});

export const marketTools = [getMarket];
