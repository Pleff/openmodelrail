# Vehicle details in format 0.1.0

The portal builds both the side elevation and the 3D mesh from the same
`appearance` and `livery`. The independent `silhouette` is a compact drawing
for consumers that use paths. It does not define 3D geometry.

All additions below are optional. Older catalogs keep their existing defaults.
Consumers using a closed schema must update their schema copy before reading
catalogs containing these fields. The format identifier stays `0.1.0`.

## Steam locomotives

Set these properties inside `appearance.steam`. Omit unknown details.
A tender cabin is independent of the tank shape and frame construction.

| Field | Values and rendering |
| --- | --- |
| `tenderCab` | Boolean. A raised crew compartment with side windows on the tender. |
| `tenderFrame` | `BOGIES` (default) or `RIGID` for axles mounted in a single frame. |
| `fuel` | `COAL` (default) or `OIL` for the tender bunker. |
| `chimneyStyle` | `STANDARD` (default) or `GIESL` for a narrow elongated ejector. |
| `feedwaterHeater` | `NONE` or `MIXING` for a mixing heater above the smokebox. |
| `waterTankCutout` | `NONE`, `SHORT` or `LONG` for the lower front edge of the side tanks. |
| `frostProtection` | Boolean. Pump enclosure and protected pipes. |
| `streamlined` | Boolean. Aerodynamic casing around the boiler. |
| `domeCover` | Boolean. Continuous fairing over the domes. |
| `highDeflectors` | Boolean. Raised mounting for Witte deflectors. |
| `boxpok` | Boolean. Recesses in the driven wheel discs. Use with `spokes` set to false on the relevant wheels. |

The Austrian 52.3440 uses this combination within its steam details.

```json
{ "tenderStyle": "TUB", "tenderCab": true }
```

## Other equipment

Set these properties directly inside `appearance`.

| Field | Values and rendering |
| --- | --- |
| `pantographStyles` | Array of `DIAMOND` or `SINGLE_ARM` in the same order as `pantographs`. Missing entries use `pantographStyle`. |
| `collectorWidths` | Array of `NARROW` or `WIDE` in pantograph order. The side view exaggerates the difference. |
| `exhaustHoods` | `PAIRED`, `OFFSET`, `SEPARATE` or `TURBINE`. Paired outlets overlap in the side view. |
| `roofFans` | `TWIN` or `LARGE`. |
| `roofAC` | Boolean. Roof-mounted cab cooling unit. |
| `articulated` | Boolean. Central joint on a two-section body. Specify the centre bogie separately. |
| `cabLayout` | `FRONT` or `BOTH_ENDS` on hood locomotives using the `CENTER_CAB` family. |
