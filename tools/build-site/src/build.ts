import { execFileSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const SPEC_DIR = path.join(REPO_ROOT, "spec", "v0.1");
const DOCS_DIR = path.join(REPO_ROOT, "docs", "v0.1");
const DATA_DIR = path.join(REPO_ROOT, "data");
const PORTAL_DIR = path.join(REPO_ROOT, "portal");
const DIST_DIR = path.join(REPO_ROOT, "dist");

function sha256(buf: Buffer): string {
  return crypto.createHash("sha256").update(buf).digest("hex");
}

function copyFileEnsureDir(src: string, dst: string): Buffer {
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  const buf = fs.readFileSync(src);
  fs.writeFileSync(dst, buf);
  return buf;
}

function collectFiles(dir: string, suffix: string): string[] {
  const out: string[] = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...collectFiles(full, suffix));
    else if (entry.isFile() && entry.name.endsWith(suffix)) out.push(full);
  }
  return out.sort();
}

type JsonSchema = Record<string, unknown>;

function buildFieldDescriptions(specDir: string): Record<"track" | "vehicle" | "prototype" | "railway" | "manufacturer" | "backlog", Record<string, string>> {
  const load = (name: string): JsonSchema =>
    JSON.parse(fs.readFileSync(path.join(specDir, name), "utf8")) as JsonSchema;
  const common = load("common.schema.json");
  const trackSchema = load("track-system.schema.json");
  const backlogSchema = load("track-backlog.schema.json");
  const manufacturerSchema = load("manufacturer-catalog.schema.json");
  const railwaySchema = load("railway-catalog.schema.json");
  const vehicleSchema = load("vehicle-catalog.schema.json");
  const protoSchema = load("prototype-catalog.schema.json");

  const getDef = (schema: JsonSchema, defName: string): JsonSchema | undefined => {
    const defs = schema.$defs as Record<string, JsonSchema> | undefined;
    return defs?.[defName];
  };

  const resolveRef = (ref: string, current: JsonSchema): { schema: JsonSchema; owner: JsonSchema } | undefined => {
    if (ref.startsWith("#/$defs/")) {
      const def = getDef(current, ref.slice("#/$defs/".length));
      return def ? { schema: def, owner: current } : undefined;
    }
    if (ref.startsWith("common.schema.json#/$defs/")) {
      const def = getDef(common, ref.slice("common.schema.json#/$defs/".length));
      return def ? { schema: def, owner: common } : undefined;
    }
    return undefined;
  };

  const walk = (
    node: JsonSchema | undefined,
    owner: JsonSchema,
    out: Record<string, string>,
    prefix: string,
    depth: number
  ): void => {
    if (!node || depth > 3) return;
    let effective = node;
    let effectiveOwner = owner;
    if (typeof node.$ref === "string") {
      const resolved = resolveRef(node.$ref, owner);
      if (resolved) {
        effective = resolved.schema;
        effectiveOwner = resolved.owner;
      }
    }
    const props = effective.properties as Record<string, JsonSchema> | undefined;
    if (!props) return;
    for (const [k, rawProp] of Object.entries(props)) {
      const fullKey = prefix ? `${prefix}.${k}` : k;
      let target = rawProp;
      let targetOwner = effectiveOwner;
      if (typeof rawProp.$ref === "string") {
        const resolved = resolveRef(rawProp.$ref, effectiveOwner);
        if (resolved) {
          target = resolved.schema;
          targetOwner = resolved.owner;
        }
      }
      const desc =
        typeof rawProp.description === "string"
          ? rawProp.description
          : typeof target.description === "string"
            ? target.description
            : undefined;
      if (desc && !out[fullKey]) {
        out[fullKey] = desc;
      }
      if (target.properties) {
        walk(target, targetOwner, out, fullKey, depth + 1);
      }
    }
  };

  const track: Record<string, string> = {};
  walk(getDef(trackSchema, "trackItem"), trackSchema, track, "", 0);
  const trackRootProps = trackSchema.properties as Record<string, JsonSchema> | undefined;
  if (typeof trackRootProps?.id?.description === "string") {
    track.catalog = trackRootProps.id.description;
  }
  for (const key of ["makerRef", "standard", "maxFlangeHeightMm", "flangewayWidthMm", "railCode", "railMaterial", "railShape", "buildHeightMm", "railHeightMm", "railHeadWidthMm", "railFootWidthMm", "ballast", "sleeper"]) {
    const prop = trackRootProps?.[key];
    if (!prop) continue;
    if (typeof prop.description === "string" && !track[key]) {
      track[key] = prop.description;
    }
    if (prop.properties) {
      walk(prop, trackSchema, track, key, 1);
    }
  }

  const vehicle: Record<string, string> = {};
  const vehicleRootProps = vehicleSchema.properties as Record<string, JsonSchema> | undefined;
  if (typeof vehicleRootProps?.makerRef?.description === "string") {
    vehicle.makerRef = vehicleRootProps.makerRef.description;
  }
  walk(getDef(vehicleSchema, "vehicleArticle"), vehicleSchema, vehicle, "", 0);
  walk(getDef(vehicleSchema, "vehicleUnit"), vehicleSchema, vehicle, "", 0);

  const prototype: Record<string, string> = {};
  walk(getDef(protoSchema, "prototypeItem"), protoSchema, prototype, "", 0);

  const railway: Record<string, string> = {};
  walk(getDef(railwaySchema, "railwayItem"), railwaySchema, railway, "", 0);

  const manufacturer: Record<string, string> = {};
  walk(getDef(manufacturerSchema, "manufacturerItem"), manufacturerSchema, manufacturer, "", 0);

  const backlog: Record<string, string> = {};
  walk(getDef(backlogSchema, "backlogTrackItem"), backlogSchema, backlog, "", 0);

  return { track, vehicle, prototype, railway, manufacturer, backlog };
}

function build(): void {
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  // 1. Copy JSON Schemas & Markdown Documentation
  const schemas: Record<string, string> = {};
  for (const abs of collectFiles(SPEC_DIR, ".schema.json")) {
    const name = path.basename(abs);
    const dst = path.join(DIST_DIR, "schema", "v0.1", name);
    copyFileEnsureDir(abs, dst);
    schemas[name.replace(".schema.json", "")] = `./schema/v0.1/${name}`;
  }

  const docs: Record<string, string> = {};
  for (const abs of collectFiles(DOCS_DIR, ".md")) {
    const name = path.basename(abs);
    const dst = path.join(DIST_DIR, "docs", "v0.1", name);
    copyFileEnsureDir(abs, dst);
    const key =
      name === "README.md"
        ? "overview"
        : name === "README.de.md"
          ? "overviewDe"
          : name.replace(".md", "");
    docs[key] = `./docs/v0.1/${name}`;
  }

  // 2. Copy data files into static API and assemble index + search index
  const tracks: Array<Record<string, unknown>> = [];
  const compatibility: Array<Record<string, unknown>> = [];
  const trackBacklog: Array<Record<string, unknown>> = [];
  const railwaysCatalogs: Array<Record<string, unknown>> = [];
  const manufacturersCatalogs: Array<Record<string, unknown>> = [];
  const prototypes: Array<Record<string, unknown>> = [];
  const vehicles: Array<Record<string, unknown>> = [];
  const digital: Array<Record<string, unknown>> = [];
  const layouts: Array<Record<string, unknown>> = [];

  const searchTracks: Array<Record<string, unknown>> = [];
  const searchTrackBacklog: Array<Record<string, unknown>> = [];
  const searchRailways: Array<Record<string, unknown>> = [];
  const searchManufacturers: Array<Record<string, unknown>> = [];
  const searchPrototypes: Array<Record<string, unknown>> = [];
  const searchVehicles: Array<Record<string, unknown>> = [];
  const searchDigital: Array<Record<string, unknown>> = [];
  const searchLayouts: Array<Record<string, unknown>> = [];
  const railwayProtoCounts = new Map<string, number>();
  const railwayVehicleCounts = new Map<string, number>();
  const makerTrackCatalogCounts = new Map<string, number>();
  const makerVehicleCatalogCounts = new Map<string, number>();
  const makerVehicleArticleCounts = new Map<string, number>();
  const makerDigitalItemCounts = new Map<string, number>();
  const makerShortNames = new Map<string, string>();

  for (const abs of collectFiles(DATA_DIR, ".omrail.json")) {
    const rel = path.relative(DATA_DIR, abs).replace(/\\/g, "/");
    const dst = path.join(DIST_DIR, "api", "v0.1", rel);
    const buf = copyFileEnsureDir(abs, dst);
    const url = `./api/v0.1/${rel}`;
    const hash = sha256(buf);
    const doc = JSON.parse(buf.toString("utf8")) as Record<string, unknown>;

    switch (doc.kind) {
      case "track-system": {
        const items = doc.items as Array<Record<string, unknown>>;
        if (typeof doc.makerRef === "string") {
          makerTrackCatalogCounts.set(doc.makerRef, (makerTrackCatalogCounts.get(doc.makerRef) ?? 0) + 1);
        }
        tracks.push({
          id: doc.id,
          name: doc.name,
          ...(typeof doc.makerRef === "string" ? { makerRef: doc.makerRef } : {}),
          scale: doc.scale,
          gaugeMm: doc.gaugeMm,
          ...(Array.isArray(doc.additionalGaugesMm) ? { additionalGaugesMm: doc.additionalGaugesMm } : {}),
          ...(typeof doc.gaugeDesignation === "string" ? { gaugeDesignation: doc.gaugeDesignation } : {}),
          ...(typeof doc.railCode === "number" ? { railCode: doc.railCode } : {}),
          ...(typeof doc.powerSystem === "string" ? { powerSystem: doc.powerSystem } : {}),
          ...(typeof doc.railShape === "string" ? { railShape: doc.railShape } : {}),
          ...(typeof doc.railHeightMm === "number" ? { railHeightMm: doc.railHeightMm } : {}),
          ballastIntegrated: Boolean((doc.ballast as { integrated?: boolean } | undefined)?.integrated),
          itemCount: items.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const it of items) {
          const ext = (it.externalRefs as Record<string, unknown> | undefined) ?? {};
          const aliases: string[] = [];
          for (const [k, v] of Object.entries(ext)) {
            if (k === "manufacturerCode") continue;
            if (Array.isArray(v)) v.forEach((x) => aliases.push(String(x)));
            else if (typeof v === "string") aliases.push(v);
          }
          searchTracks.push({
            catalogId: doc.id,
            scale: doc.scale,
            gaugeMm: doc.gaugeMm,
            ...(Array.isArray(doc.additionalGaugesMm) ? { additionalGaugesMm: doc.additionalGaugesMm } : {}),
            ...(typeof doc.gaugeDesignation === "string" ? { gaugeDesignation: doc.gaugeDesignation } : {}),
            ...(typeof doc.railCode === "number" ? { railCode: doc.railCode } : {}),
            powerSystem: doc.powerSystem,
            id: it.id,
            article: it.article,
            name: it.name,
            kind: it.kind,
            ...(it.hand ? { hand: it.hand } : {}),
            ...(typeof ext.manufacturerCode === "string" ? { code: ext.manufacturerCode } : {}),
            ...(aliases.length > 0 ? { aliases } : {}),
            ...(it.certainty ? { certainty: it.certainty } : {}),
          });
        }
        break;
      }
      case "track-compatibility": {
        const pairs = doc.pairs as Array<unknown>;
        compatibility.push({
          id: doc.id,
          name: doc.id,
          pairCount: pairs.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        break;
      }
      case "track-backlog": {
        const items = doc.items as Array<Record<string, unknown>>;
        const openCount = items.filter((it) => it.status === "OPEN").length;
        trackBacklog.push({
          id: doc.id,
          name: doc.name,
          itemCount: items.length,
          openCount,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const it of items) {
          searchTrackBacklog.push({
            backlogId: doc.id,
            id: `${it.catalogId}:${it.article}`,
            catalogId: it.catalogId,
            ...(typeof it.makerRef === "string" ? { makerRef: it.makerRef } : {}),
            article: it.article,
            name: it.name,
            scale: it.scale,
            gaugeMm: it.gaugeMm,
            ...(Array.isArray(it.additionalGaugesMm) ? { additionalGaugesMm: it.additionalGaugesMm } : {}),
            ...(typeof it.gaugeDesignation === "string" ? { gaugeDesignation: it.gaugeDesignation } : {}),
            ...(typeof it.expectedKind === "string" ? { expectedKind: it.expectedKind } : {}),
            status: it.status,
            reason: it.reason,
            priority: it.priority,
            neededInfo: it.neededInfo,
            ...(it.knownSpecs ? { knownSpecs: it.knownSpecs } : {}),
            ...(Array.isArray(it.relatedRefs) ? { relatedRefs: it.relatedRefs } : {}),
            ...(typeof it.origin === "string" ? { origin: it.origin } : {}),
            ...(typeof it.note === "string" ? { note: it.note } : {}),
          });
        }
        break;
      }
      case "manufacturer-catalog": {
        const items = doc.manufacturers as Array<Record<string, unknown>>;
        manufacturersCatalogs.push({
          id: doc.id,
          name: doc.name,
          itemCount: items.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const m of items) {
          makerShortNames.set(String(m.id), String(m.shortName));
          searchManufacturers.push({
            catalogId: doc.id,
            id: m.id,
            code: m.code,
            shortName: m.shortName,
            name: m.name,
            ...(m.aliases ? { aliases: m.aliases } : {}),
            ...(m.i18n ? { i18n: m.i18n } : {}),
            ...(m.domains ? { domains: m.domains } : {}),
            ...(m.country ? { country: m.country } : {}),
            ...(m.founded !== undefined ? { founded: m.founded } : {}),
            ...(m.dissolved !== undefined ? { dissolved: m.dissolved } : {}),
            ...(m.nmraManufacturerId !== undefined ? { nmraManufacturerId: m.nmraManufacturerId } : {}),
            ...(m.parentRef ? { parentRef: m.parentRef } : {}),
            ...(m.predecessorRefs ? { predecessorRefs: m.predecessorRefs } : {}),
            ...(m.successorRefs ? { successorRefs: m.successorRefs } : {}),
            ...(m.wikidataId ? { wikidataId: m.wikidataId } : {}),
            ...(m.website ? { website: m.website } : {}),
            ...(m.certainty ? { certainty: m.certainty } : {}),
            ...(m.note ? { note: m.note } : {}),
          });
        }
        break;
      }
      case "railway-catalog": {
        const items = doc.railways as Array<Record<string, unknown>>;
        railwaysCatalogs.push({
          id: doc.id,
          name: doc.name,
          itemCount: items.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const r of items) {
          searchRailways.push({
            catalogId: doc.id,
            id: r.id,
            code: r.code,
            shortName: r.shortName,
            name: r.name,
            ...(r.aliases ? { aliases: r.aliases } : {}),
            ...(r.i18n ? { i18n: r.i18n } : {}),
            ...(r.kind ? { kind: r.kind } : {}),
            ...(r.countries ? { countries: r.countries } : {}),
            ...(r.uicCode ? { uicCode: r.uicCode } : {}),
            ...(r.vkm ? { vkm: r.vkm } : {}),
            ...(r.founded !== undefined ? { founded: r.founded } : {}),
            ...(r.dissolved !== undefined ? { dissolved: r.dissolved } : {}),
            ...(r.eras ? { eras: r.eras } : {}),
            ...(r.parentRef ? { parentRef: r.parentRef } : {}),
            ...(r.predecessorRefs ? { predecessorRefs: r.predecessorRefs } : {}),
            ...(r.successorRefs ? { successorRefs: r.successorRefs } : {}),
            ...(r.wikidataId ? { wikidataId: r.wikidataId } : {}),
            ...(r.website ? { website: r.website } : {}),
            ...(r.certainty ? { certainty: r.certainty } : {}),
            ...(r.note ? { note: r.note } : {}),
          });
        }
        break;
      }
      case "prototype-catalog": {
        const items = doc.prototypes as Array<Record<string, unknown>>;
        prototypes.push({
          id: doc.id,
          name: doc.name,
          itemCount: items.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const p of items) {
          const pRailwayRefs = Array.isArray(p.railwayRefs) ? (p.railwayRefs as string[]) : undefined;
          if (pRailwayRefs) {
            for (const rref of pRailwayRefs) {
              railwayProtoCounts.set(rref, (railwayProtoCounts.get(rref) ?? 0) + 1);
            }
          }
          searchPrototypes.push({
            catalogId: doc.id,
            id: p.id,
            code: p.code,
            class: p.class,
            ...(p.aliases ? { aliases: p.aliases } : {}),
            name: p.name,
            kind: p.kind,
            ...(p.category ? { category: p.category } : {}),
            traction: p.traction,
            axleFormula: p.axleFormula,
            ...(p.lengthMm !== undefined ? { lengthMm: p.lengthMm } : {}),
            ...(p.vmaxKmh !== undefined ? { vmaxKmh: p.vmaxKmh } : {}),
            ...(p.builtFrom !== undefined ? { builtFrom: p.builtFrom } : {}),
            ...(p.builtTo !== undefined ? { builtTo: p.builtTo } : {}),
            ...(p.eras ? { eras: p.eras } : {}),
            ...(pRailwayRefs?.length ? { railwayRefs: pRailwayRefs } : {}),
            ...(p.certainty ? { certainty: p.certainty } : {}),
          });
        }
        break;
      }
      case "vehicle-catalog": {
        const articles = doc.articles as Array<Record<string, unknown>>;
        if (typeof doc.makerRef === "string") {
          makerVehicleCatalogCounts.set(doc.makerRef, (makerVehicleCatalogCounts.get(doc.makerRef) ?? 0) + 1);
          makerVehicleArticleCounts.set(
            doc.makerRef,
            (makerVehicleArticleCounts.get(doc.makerRef) ?? 0) + articles.length
          );
        }
        vehicles.push({
          id: doc.id,
          name: doc.name,
          ...(typeof doc.makerRef === "string" ? { makerRef: doc.makerRef } : {}),
          scale: doc.scale,
          ...(typeof doc.gaugeMm === "number" ? { gaugeMm: doc.gaugeMm } : {}),
          articleCount: articles.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const a of articles) {
          const units = (a.units as Array<Record<string, unknown>> | undefined) ?? [];
          const u0 = units[0] ?? {};
          const dig = (u0.digital as Record<string, unknown> | undefined) ?? {};
          const sumUnits = units.reduce(
            (s, u) => s + (typeof u.lengthMm === "number" ? u.lengthMm : 0),
            0
          );
          const len =
            typeof a.setLengthMm === "number" ? a.setLengthMm : Math.round(sumUnits * 100) / 100;
          const isUnsplit = units.length === 0;
          const category = isUnsplit ? a.category : u0.category;
          const eras = (isUnsplit ? a.eras : u0.eras) as string[] | undefined;
          const railwayRefs = (isUnsplit ? a.railwayRefs : u0.railwayRefs) as string[] | undefined;
          const allArtRailwayRefs = new Set<string>(railwayRefs ?? []);
          for (const u of units) {
            if (Array.isArray(u.railwayRefs)) {
              for (const rr of u.railwayRefs as string[]) allArtRailwayRefs.add(rr);
            }
          }
          for (const rr of allArtRailwayRefs) {
            railwayVehicleCounts.set(rr, (railwayVehicleCounts.get(rr) ?? 0) + 1);
          }
          searchVehicles.push({
            catalogId: doc.id,
            scale: doc.scale,
            ...(typeof doc.gaugeMm === "number" ? { gaugeMm: doc.gaugeMm } : {}),
            powerSystem: doc.powerSystem,
            id: a.id,
            article: a.article,
            name: a.name,
            ...(a.ean ? { ean: a.ean } : {}),
            kind: isUnsplit ? "SET" : (u0.kind ?? "OTHER"),
            ...(category ? { category } : {}),
            ...(u0.traction ? { traction: u0.traction } : {}),
            ...(eras?.length ? { eras } : {}),
            ...(railwayRefs?.length ? { railwayRefs } : {}),
            lengthMm: len,
            ...(u0.prototypeRef || a.prototypeRef ? { prototypeRef: u0.prototypeRef ?? a.prototypeRef } : {}),
            ...(dig.decoder ? { digitalDecoder: dig.decoder } : {}),
            ...(dig.sound !== undefined ? { sound: dig.sound } : {}),
            ...(a.certainty ? { certainty: a.certainty } : {}),
          });
        }
        break;
      }
      case "digital-catalog": {
        const items = doc.items as Array<Record<string, unknown>>;
        digital.push({
          id: doc.id,
          name: doc.name,
          domain: doc.domain,
          itemCount: items.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        for (const it of items) {
          const itemMakerRef =
            typeof it.makerRef === "string"
              ? it.makerRef
              : typeof doc.makerRef === "string"
                ? doc.makerRef
                : undefined;
          if (itemMakerRef) {
            makerDigitalItemCounts.set(itemMakerRef, (makerDigitalItemCounts.get(itemMakerRef) ?? 0) + 1);
          }
          searchDigital.push({
            catalogId: doc.id,
            domain: doc.domain,
            id: it.id,
            type: it.type,
            ...(it.article ? { article: it.article } : {}),
            name: it.name,
            ...(itemMakerRef ? { makerRef: itemMakerRef } : {}),
            ...(it.scale ? { scale: it.scale } : {}),
            ...(it.country ? { country: it.country } : {}),
            ...(it.era ? { era: it.era } : {}),
            ...(it.signalSystemRef ? { signalSystemRef: it.signalSystemRef } : {}),
            ...(it.signalTypeCode ? { signalTypeCode: it.signalTypeCode } : {}),
            ...(it.construction ? { construction: it.construction } : {}),
            ...(it.mastType ? { mastType: it.mastType } : {}),
            ...(it.controlMethod ? { controlMethod: it.controlMethod } : {}),
            ...(Array.isArray(it.supportedAspects) ? { supportedAspects: it.supportedAspects } : {}),
            ...(it.driveType ? { driveType: it.driveType } : {}),
            ...(it.mounting ? { mounting: it.mounting } : {}),
            ...(it.hand ? { hand: it.hand } : {}),
            ...(it.universal !== undefined ? { universal: it.universal } : {}),
            ...(Array.isArray(it.compatibleTrackSystems) ? { compatibleTrackSystems: it.compatibleTrackSystems } : {}),
            ...(it.frogPolarization !== undefined ? { frogPolarization: it.frogPolarization } : {}),
            ...(it.detectionMethod ? { detectionMethod: it.detectionMethod } : {}),
            ...(it.recommendedDecoderRef ? { recommendedDecoderRef: it.recommendedDecoderRef } : {}),
            ...(it.productUrl ? { productUrl: it.productUrl } : {}),
            ...(it.manualUrl ? { manualUrl: it.manualUrl } : {}),
          });
        }
        break;
      }
      case "layout": {
        const placed = doc.tracks as Array<unknown>;
        layouts.push({
          id: doc.id,
          name: doc.name,
          scale: doc.scale,
          gaugeMm: doc.gaugeMm,
          ...(Array.isArray(doc.additionalGaugesMm) ? { additionalGaugesMm: doc.additionalGaugesMm } : {}),
          ...(typeof doc.gaugeDesignation === "string" ? { gaugeDesignation: doc.gaugeDesignation } : {}),
          profiles: doc.profiles,
          trackCount: placed.length,
          bytes: buf.length,
          url,
          sha256: hash,
        });
        searchLayouts.push({
          id: doc.id,
          name: doc.name,
          scale: doc.scale,
          gaugeMm: doc.gaugeMm,
          ...(Array.isArray(doc.additionalGaugesMm) ? { additionalGaugesMm: doc.additionalGaugesMm } : {}),
          ...(typeof doc.gaugeDesignation === "string" ? { gaugeDesignation: doc.gaugeDesignation } : {}),
          profiles: doc.profiles,
          trackCount: placed.length,
          url,
        });
        break;
      }
    }
  }

  for (const r of searchRailways) {
    const rid = String(r.id);
    r.prototypeCount = railwayProtoCounts.get(rid) ?? 0;
    r.vehicleCount = railwayVehicleCounts.get(rid) ?? 0;
  }
  searchRailways.sort(
    (a, b) =>
      Number(b.vehicleCount) + Number(b.prototypeCount) - (Number(a.vehicleCount) + Number(a.prototypeCount)) ||
      String(a.shortName).localeCompare(String(b.shortName))
  );

  // Enrich resolved display `maker` shortName alongside canonical `makerRef`
  for (const tr of tracks) {
    if (typeof tr.makerRef === "string" && makerShortNames.has(tr.makerRef)) {
      tr.maker = makerShortNames.get(tr.makerRef);
    }
  }
  for (const v of vehicles) {
    if (typeof v.makerRef === "string" && makerShortNames.has(v.makerRef)) {
      v.maker = makerShortNames.get(v.makerRef);
    }
  }
  for (const d of searchDigital) {
    if (typeof d.makerRef === "string" && makerShortNames.has(d.makerRef)) {
      d.maker = makerShortNames.get(d.makerRef);
    }
  }
  for (const b of searchTrackBacklog) {
    if (typeof b.makerRef === "string" && makerShortNames.has(b.makerRef)) {
      b.maker = makerShortNames.get(b.makerRef);
    }
  }
  for (const m of searchManufacturers) {
    const mid = String(m.id);
    m.trackCatalogCount = makerTrackCatalogCounts.get(mid) ?? 0;
    m.vehicleCatalogCount = makerVehicleCatalogCounts.get(mid) ?? 0;
    m.vehicleArticleCount = makerVehicleArticleCounts.get(mid) ?? 0;
    m.digitalItemCount = makerDigitalItemCounts.get(mid) ?? 0;
  }
  searchManufacturers.sort(
    (a, b) =>
      Number(b.vehicleArticleCount) + Number(b.trackCatalogCount) * 20 + Number(b.digitalItemCount) * 5 -
        (Number(a.vehicleArticleCount) + Number(a.trackCatalogCount) * 20 + Number(a.digitalItemCount) * 5) ||
      String(a.shortName).localeCompare(String(b.shortName))
  );

  tracks.sort((a, b) => String(a.id).localeCompare(String(b.id)));
  vehicles.sort((a, b) => String(a.id).localeCompare(String(b.id)));

  const indexObj = {
    omrail: "0.1.0",
    status: "under-development",
    generatedAt: new Date().toISOString(),
    licenseData: "CC0-1.0",
    licenseSpec: "MIT",
    docs,
    schemas,
    tracks,
    compatibility,
    trackBacklog,
    manufacturers: manufacturersCatalogs,
    railways: railwaysCatalogs,
    prototypes,
    vehicles,
    digital,
    layouts,
  };
  fs.mkdirSync(path.join(DIST_DIR, "api", "v0.1"), { recursive: true });
  fs.writeFileSync(path.join(DIST_DIR, "api", "v0.1", "index.json"), JSON.stringify(indexObj, null, 2) + "\n", "utf8");

  const searchIndexObj = {
    tracks: searchTracks,
    trackBacklog: searchTrackBacklog,
    manufacturers: searchManufacturers,
    railways: searchRailways,
    prototypes: searchPrototypes,
    vehicles: searchVehicles,
    digital: searchDigital,
    layouts: searchLayouts,
  };
  fs.mkdirSync(path.join(DIST_DIR, "data"), { recursive: true });
  fs.writeFileSync(path.join(DIST_DIR, "data", "search-index.json"), JSON.stringify(searchIndexObj) + "\n", "utf8");
  const fieldDescriptions = buildFieldDescriptions(SPEC_DIR);
  fs.writeFileSync(
    path.join(DIST_DIR, "data", "field-descriptions.json"),
    JSON.stringify(fieldDescriptions, null, 2) + "\n",
    "utf8"
  );

  // 3. Generate llms.txt
  const llmsLines = [
    "# OpenModelRail (omrail) v0.1",
    "",
    "> Open, machine- and AI-readable data standard and CC0 1.0 dataset for model railway track systems, rolling stock, prototypes, digital hardware (command stations, boosters, feedback modules, decoders & CVs, turnout drives, reverse loop modules, signal systems & hardware), and layout exchange.",
    ">",
    "> Status: UNDER DEVELOPMENT (Draft v0.1) — Schemas, field names, and catalog IDs may still change without notice.",
    "",
    "## Summary Counts",
    `- Track systems: ${tracks.length} catalogs (${searchTracks.length} items)`,
    `- Track compatibility overrides: ${compatibility.reduce((s, c) => s + Number(c.pairCount ?? 0), 0)} pairs`,
    `- Track backlog: ${trackBacklog.reduce((s, b) => s + Number(b.itemCount ?? 0), 0)} items (${trackBacklog.reduce((s, b) => s + Number(b.openCount ?? 0), 0)} open)`,
    `- Model-railway manufacturers & brands: ${manufacturersCatalogs.length} catalogs (${searchManufacturers.length} manufacturers)`,
    `- Railway operators & administrations: ${railwaysCatalogs.length} catalogs (${searchRailways.length} railways)`,
    `- Prototype rolling stock: ${prototypes.length} catalogs (${searchPrototypes.length} prototypes)`,
    `- Vehicle catalogs: ${vehicles.length} catalogs (${searchVehicles.length} articles)`,
    `- Digital & signal hardware: ${digital.length} catalogs (${searchDigital.length} items)`,
    `- Reference layouts: ${layouts.length}`,
    "",
    "## Key Conventions for AI & Developers",
    "- Units: millimeters (`mm`), degrees (`deg`), kilometers per hour (`km/h`).",
    "- Global IDs: `<namespace>:<local-id>` (e.g., `n-minitrix:14954`, `de-hv:system`).",
    "- Track items include both `parametric` specs and canonical `geometry.ports` / `geometry.paths` (`line`, `arc`, and `bezier` segments) / `geometry.states`.",
    "- All catalogs use a uniform slim provenance model (shared `sources` register + item `src`, `certainty`, and optional direct `productUrl` / `manualUrl`), and vehicle catalogs include semantic digital function roles (`F0..F68`).",
    "- Data license: CC0 1.0 Universal (no retail prices included). Spec & tools license: MIT.",
    "",
    "## Entry Points",
    "- [API Manifest (JSON)](./api/v0.1/index.json): Complete catalog index with counts, URLs, and SHA-256 checksums.",
    "- [Search Index (JSON)](./data/search-index.json): Compact client-side index across all tracks, vehicles, digital items, and layouts.",
    "",
    "## Human-Readable Format Documentation",
    ...Object.entries(docs).map(([k, u]) => `- [${k}](${u})`),
    "",
    "## JSON Schemas (Draft 2020-12)",
    ...Object.entries(schemas).map(([k, u]) => `- [${k}](${u})`),
    "",
    "## Track Systems",
    ...tracks.map((tr) => `- [${tr.name}](${tr.url}): ${tr.itemCount} items (${tr.scale}, ${tr.gaugeMm} mm)`),
    ...compatibility.map((c) => `- [Track Compatibility Matrix](${c.url}): ${c.pairCount} system pairs`),
    "",
    "## Track Backlog (Missing Articles)",
    ...trackBacklog.map((b) => `- [${b.name}](${b.url}): ${b.itemCount} items (${b.openCount} open)`),
    "",
    "## Model-Railway Manufacturers & Brands",
    ...manufacturersCatalogs.map((m) => `- [${m.name}](${m.url}): ${m.itemCount} manufacturers`),
    "",
    "## Railway Operators & Administrations",
    ...railwaysCatalogs.map((r) => `- [${r.name}](${r.url}): ${r.itemCount} railways`),
    "",
    "## Prototype Rolling Stock",
    ...prototypes.map((p) => `- [${p.name}](${p.url}): ${p.itemCount} prototypes`),
    "",
    "## Vehicle Catalogs",
    ...vehicles.map((v) => `- [${v.name}](${v.url}): ${v.articleCount} articles`),
    "",
    "## Digital Hardware & Signals",
    ...digital.map((d) => `- [${d.name}](${d.url}): ${d.itemCount} items (${d.domain})`),
    "",
    "## Reference Layouts",
    ...layouts.map((l) => `- [${l.name}](${l.url}): ${l.trackCount} tracks`),
    "",
  ];
  fs.writeFileSync(path.join(DIST_DIR, "llms.txt"), llmsLines.join("\n"), "utf8");

  // 4. Copy portal static assets & compile portal TypeScript
  copyFileEnsureDir(path.join(PORTAL_DIR, "index.html"), path.join(DIST_DIR, "index.html"));
  copyFileEnsureDir(path.join(PORTAL_DIR, "styles.css"), path.join(DIST_DIR, "styles.css"));
  copyFileEnsureDir(path.join(PORTAL_DIR, "config.js"), path.join(DIST_DIR, "config.js"));
  fs.writeFileSync(path.join(DIST_DIR, ".nojekyll"), "", "utf8");

  const tscBin = path.join(REPO_ROOT, "tools", "build-site", "node_modules", "typescript", "bin", "tsc");
  execFileSync(process.execPath, [tscBin, "-p", path.join(PORTAL_DIR, "tsconfig.json")], { stdio: "inherit" });

  console.log(
    `Built dist/: ${tracks.length} track catalogs (${searchTracks.length} items), ` +
      `${manufacturersCatalogs.length} manufacturer catalogs (${searchManufacturers.length} manufacturers), ` +
      `${railwaysCatalogs.length} railway catalogs (${searchRailways.length} railways), ` +
      `${vehicles.length} vehicle catalogs (${searchVehicles.length} articles), ` +
      `${digital.length} digital catalogs (${searchDigital.length} items), ${layouts.length} layouts.`
  );
}

build();
