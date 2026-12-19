import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { omrailToOmrif, omrifToOmrail } from "./convert.js";
import type { OmrailLayoutDoc, OmrailTrackItem, OmrifDocument } from "./types.js";

function loadTrackCatalogs(dir: string): Map<string, OmrailTrackItem> {
  const map = new Map<string, OmrailTrackItem>();
  if (!fs.existsSync(dir)) return map;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".omrail.json")) continue;
    const raw = JSON.parse(fs.readFileSync(path.join(dir, entry.name), "utf8")) as {
      kind?: string;
      items?: OmrailTrackItem[];
    };
    if (raw.kind === "track-system" && Array.isArray(raw.items)) {
      for (const item of raw.items) {
        map.set(item.id, item);
      }
    }
  }
  return map;
}

function usage(): never {
  console.error(
    "Usage:\n" +
      "  omrif-convert to-omrail <input.omrif.json> [output.omrail.json]\n" +
      "  omrif-convert to-omrif <input.omrail.json> [output.omrif.json] [--catalogs <dir>]"
  );
  process.exit(1);
}

const args = process.argv.slice(2);
const mode = args[0];
const inputPath = args[1];
if (!mode || !inputPath) usage();

let outputPath: string | undefined;
let catalogsDir: string | undefined;

for (let i = 2; i < args.length; i++) {
  if (args[i] === "--catalogs" && args[i + 1]) {
    catalogsDir = args[++i];
  } else if (!outputPath) {
    outputPath = args[i];
  }
}

const rawInput = JSON.parse(fs.readFileSync(inputPath, "utf8"));
let output: unknown;

if (mode === "to-omrail") {
  output = omrifToOmrail(rawInput as OmrifDocument);
} else if (mode === "to-omrif") {
  const defaultCatalogs = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "data", "tracks");
  const lookup = loadTrackCatalogs(catalogsDir ?? defaultCatalogs);
  output = omrailToOmrif(rawInput as OmrailLayoutDoc, lookup);
} else {
  usage();
}

const json = `${JSON.stringify(output, null, 2)}\n`;
if (outputPath) {
  fs.mkdirSync(path.dirname(path.resolve(outputPath)), { recursive: true });
  fs.writeFileSync(outputPath, json, "utf8");
  console.log(`Wrote ${outputPath}`);
} else {
  process.stdout.write(json);
}
