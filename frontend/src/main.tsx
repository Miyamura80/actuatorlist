import "./styles";
import { getModelContext } from "./lib/webmcp-context";
import { mountApp } from "./startup";

// Hands read-only catalog tools to in-browser agents. They answer from the
// catalog, so they load only where a browser has the API.
if (getModelContext()) import("./lib/webmcp").then((m) => m.registerWebMcp()).catch(() => {});
mountApp(document.getElementById("root") as HTMLElement);
