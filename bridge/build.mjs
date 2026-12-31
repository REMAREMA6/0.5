// Writes gateway/terminal-bridge.js, the copy of the translator the Worker carries to the machine.
import { readFileSync, writeFileSync } from "node:fs";
const at = (p) => new URL(p, import.meta.url);
writeFileSync(at("../gateway/terminal-bridge.js"), "// Made from bridge/terminal-bridge.mjs by bridge/build.mjs. Do not edit.\nexport default " + JSON.stringify(readFileSync(at("./terminal-bridge.mjs"), "utf8")) + ";\n");
