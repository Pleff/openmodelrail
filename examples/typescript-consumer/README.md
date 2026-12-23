# OpenModelRail TypeScript Consumer Example

Zero-dependency example client demonstrating how track planners, layout controllers, decoder programmers, and inventory apps consume **OpenModelRail (`omrail`) v0.1** data.

## Included Files

- [`omrail-client.ts`](omrail-client.ts) — minimal strongly typed client (`OpenModelRailClient`) supporting both local `dist/` folders (`fromLocalDist`) and remote HTTP endpoints (`fromRemoteUrl`).
- [`demo.ts`](demo.ts) — end-to-end demo covering all 4 layers:
  1. Loading a track turnout (`n-minitrix:14954`) and finding compatible system-specific (`minitrix:14934`) + universal turnout drives.
  2. Resolving a 2-wing semaphore (`viessmann-h0:4503`) to its `de-hv:system` aspect definitions and recommended decoder (`esu:51830`).
  3. Reading a flagship decoder (`esu:59610`) with its CV29 bitmask.
  4. Resolving a rolling stock article (`h0-maerklin:39322`) against its linked prototype (`model > prototype` override rule).

## Run Locally

First build `dist/` via `tools/build-site`, then run `demo.ts` using `tsx`:

```bash
npm --prefix tools/build-site run build
tools/build-site/node_modules/.bin/tsx examples/typescript-consumer/demo.ts
```

*(On Windows PowerShell, use `npm.cmd` and `tools\build-site\node_modules\.bin\tsx.cmd`.)*

## Remote Usage (GitHub Pages)

```ts
import { OpenModelRailClient } from "./omrail-client.js";

const client = OpenModelRailClient.fromRemoteUrl("https://pleff.github.io/openmodelrail/");
const drives = await client.findCompatibleDrives("h0-maerklin-c");
```
