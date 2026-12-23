// Runnable demo showing how external software consumes OpenModelRail v0.1 data.
// Run from repo root (after `npm run build` in tools/build-site):
//   node --import ./tools/build-site/node_modules/tsx/dist/loader.mjs examples/typescript-consumer/demo.ts

import path from "node:path";
import { fileURLToPath } from "node:url";
import { OpenModelRailClient } from "./omrail-client.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(here, "..", "..", "dist");

async function main() {
  const client = OpenModelRailClient.fromLocalDist(distDir);
  const idx = await client.getIndex();
  console.log(
    `OpenModelRail ${idx.omrail}: ${idx.tracks.length} track catalogs, ` +
      `${idx.vehicles.length} vehicle catalogs, ${idx.digital.length} digital catalogs\n`
  );

  // 1. Track turnout + compatible turnout drives (system-specific + universal)
  const minitrix = await client.getTrackCatalog("n-minitrix");
  const leftTurnout = minitrix?.items.find((it) => it.id === "n-minitrix:14954");
  const drives = await client.findCompatibleDrives("n-minitrix", "LEFT");
  console.log("1) Turnout:", leftTurnout?.id, leftTurnout?.name);
  console.log(
    `   Geometry: ${leftTurnout?.geometry.ports.length} ports, ${leftTurnout?.geometry.paths.length} paths`
  );
  console.log("   System-specific drives (LEFT):", drives.systemSpecific.map((d) => d.id).join(", "));
  console.log("   Universal drives:", drives.universal.slice(0, 4).map((d) => d.id).join(", "), "…\n");

  // 2. Signal hardware + resolved system aspects + recommended decoder
  const sig = await client.getSignalWithAspects("viessmann-h0:4503");
  console.log("2) Signal:", sig?.hardware.id, sig?.hardware.name);
  console.log("   System:", sig?.systemName, "| Decoder:", sig?.hardware.recommendedDecoderRef);
  console.log("   Aspects:", sig?.aspects.map((a) => `${a.code} (${a.meaning})`).join(", "), "\n");

  // 3. Decoder + CV29 bitmask
  const dec = await client.getDecoder("esu:59610");
  const cv29 = dec?.cvs?.find((c) => c.cv === 29);
  console.log("3) Decoder:", dec?.id, dec?.name, `(CV8=${dec?.nmraManufacturerId})`);
  console.log("   CV29 bits:", cv29?.bitmask?.map((b) => `Bit ${b.bit}=${b.name}`).join(", "), "\n");

  // 4. Vehicle article + linked prototype (model > prototype override rule)
  const veh = await client.resolveVehicleWithPrototype("h0-maerklin", "39322");
  console.log("4) Vehicle:", veh?.article.id, veh?.article.name);
  console.log("   Prototype:", veh?.prototype?.id, veh?.prototype?.class);
  console.log("   Effective:", JSON.stringify(veh?.effective));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
