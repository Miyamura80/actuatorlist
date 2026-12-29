import { marketBody } from "../market/page";

// Markdown twin of /api/v1/market: the /market twin under its own H1.
export const getMarketMd = (): string => `# Robot actuator market\n\n${marketBody()}`;
