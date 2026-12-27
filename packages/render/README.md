# `@openmodelrail/render`

Zero-dependency **2D SVG renderers**, **3D mesh builders / WebGL viewers**, and **track compatibility engine** for **OpenModelRail (`omrail`) v0.1**.

- **License:** MIT
- **Runtime dependencies:** none (`0`)
- **Environments:** Browser, Node.js, Electron, Deno, Bun
- **Single source of truth:** compiled directly from `portal/src/` with full TypeScript `.d.ts` declarations.

## Build & Test

```bash
node packages/render/scripts/build.mjs
node --test packages/render/test/render.test.mjs
```

## Subpath Exports

- `@openmodelrail/render` — full barrel export
- `@openmodelrail/render/svg` — `renderTrackSvg`, `renderVehicleElevationSvg`, `renderTrainElevationSvg`, `renderLayoutSvg`
- `@openmodelrail/render/signals` — `renderSignalSvg`
- `@openmodelrail/render/track-profile` — `resolveTrackProfile`, `resolveClearanceEnvelope`, `renderTrackCrossSectionSvg`
- `@openmodelrail/render/vehicle-appearance` — `resolveVehicleVisual`
- `@openmodelrail/render/vehicle-set` — `resolveVehicleSet`, `findSingleArticles`
- `@openmodelrail/render/track3d` — `buildTrackMesh`, `mountTrack3D`
- `@openmodelrail/render/vehicle3d` — `buildVehicleMesh`, `buildTrainMesh`, `mountVehicle3D`
- `@openmodelrail/render/compatibility` — `resolveTrackCompatibility`, `listCompatibleSystemsForCatalog`

## Usage Examples

### 1. Track 2D Top-Down & Cross-Section SVG

```ts
import {
  renderTrackSvg,
  resolveTrackProfile,
  renderTrackCrossSectionSvg,
} from "@openmodelrail/render";

const topDownSvg = renderTrackSvg(turnoutItem, 0, catalog.gaugeMm);
const profile = resolveTrackProfile(catalog, turnoutItem);
const crossSectionSvg = renderTrackCrossSectionSvg(profile, "de", {
  clearance: "NEM102",
});
```

### 2. Signal SVG (H/V, Ks, Hl, ÖBB, SBB, Formsignale, NL/FR/GB)

```ts
import { renderSignalSvg } from "@openmodelrail/render/signals";

const svg = renderSignalSvg({
  signalSystemRef: "de-hv:system",
  construction: "SEMAPHORE",
  mastType: "LATTICE",
  aspect: { code: "Hp0", name: "Halt", meaning: "STOP", lights: ["red"] },
  allAspects: [
    { code: "Hp0", name: "Halt", meaning: "STOP", lights: ["red"] },
    { code: "Hp1", name: "Fahrt", meaning: "PROCEED", lights: ["green"] },
    { code: "Hp2", name: "Langsamfahrt", meaning: "PROCEED_SLOW", lights: ["green", "yellow"] },
  ],
});
```

### 3. Vehicle Elevation SVG & Raw 3D Mesh

```ts
import {
  resolveVehicleVisual,
  renderVehicleElevationSvg,
  buildVehicleMesh,
} from "@openmodelrail/render";

const visual = resolveVehicleVisual({ prototype, unit, article });
const elevationSvg = renderVehicleElevationSvg(visual);
const { mesh } = buildVehicleMesh(visual); // triangle positions, normals, colors (number[])
```

Sets with several units are drawn as one train at a common scale:

```ts
import { resolveVehicleSet, renderTrainElevationSvg, buildTrainMesh } from "@openmodelrail/render";

const parts = resolveVehicleSet(article, catalog.scaleRatio, (id) => prototypesById.get(id));
const trainSvg = renderTrainElevationSvg(parts.map((p) => ({ visual: p.visual, badge: `${p.firstUnit + 1}` })));
const train = buildTrainMesh(parts.map((p) => p.visual));
```

### 4. Track Compatibility Check

```ts
import { resolveTrackCompatibility } from "@openmodelrail/render/compatibility";

const result = resolveTrackCompatibility(systemA, systemB, overrides);
console.log(result.compatibility, result.reasons);
```
