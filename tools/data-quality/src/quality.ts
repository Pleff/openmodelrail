type Fields = Record<string, unknown>;
type Unit = Fields & {
  kind: string; category?: string; prototypeRef?: string;
  digital?: { decoder?: string; functions?: { key: number; label: string; role?: string }[] };
};
type Article = Fields & {
  id: string; article: string; name: string; category?: string; units?: Unit[];
  unitCount?: number; prototypeRef?: string; src?: string; prov?: Record<string, string>;
};
type Prototype = Fields & {
  id: string; class: string; aliases?: string[]; src?: string; appearance?: Fields;
};
type Catalog = { id: string; sources: Fields };
export type Vehicles = Catalog & { articles: Article[] };
export type Prototypes = Catalog & { prototypes: Prototype[] };

const groups = ["Lokomotiven", "Triebwagen", "Triebzüge", "Personenwagen",
  "Güterwagen", "Sonderfahrzeuge", "Unbestimmt", "Gemischt"];

function group(a: Article, u?: Unit) {
  const cat = u?.category ?? a.category ?? "";
  if (cat === "MAINTENANCE" || /kranwagen|kranzug|schienenreinigungswagen|messsteuerwagen|schneepflug/i.test(a.name))
    return "Sonderfahrzeuge";
  if (u?.kind === "LOCO") return "Lokomotiven";
  if (u?.kind === "RAILCAR") {
    return /triebzug|triebzüge/i.test(a.name) || (a.fixedConsist && (a.units?.length ?? 0) > 1)
      ? "Triebzüge" : "Triebwagen";
  }
  if (["PASSENGER", "CONTROL_TRAILER", "DINING", "SLEEPING", "BAGGAGE"].includes(cat)) return "Personenwagen";
  if (["FREIGHT", "BOX", "OPEN", "TANK", "HOPPER", "FLAT", "FREIGHTMIX"].includes(cat)) return "Güterwagen";
  return "Unbestimmt";
}

const present = (v: unknown) => Array.isArray(v) ? v.length > 0 :
  typeof v === "string" ? v.trim().length > 0 : v != null;

function metrics() {
  return {
    articles: 0, units: 0, multipart: 0, unsplit: 0, partial: 0, missingSources: 0,
    linked: 0, withoutRef: 0, invalidOnly: 0, validRefs: 0, invalidRefs: 0,
    fields: {} as Record<string, { applicable: number; missing: number }>
  };
}
type Metrics = ReturnType<typeof metrics>;

function check(m: Metrics, key: string, value: unknown) {
  const field = m.fields[key] ??= { applicable: 0, missing: 0 };
  field.applicable++;
  if (!present(value)) field.missing++;
}

function candidates() {
  const keys = new Map<string, Set<string>>();
  return {
    add(key: string, id: string) {
      if (!keys.has(key)) keys.set(key, new Set());
      keys.get(key)!.add(id);
    },
    duplicates() {
      return [...keys].filter(([, ids]) => ids.size > 1)
        .map(([key, ids]) => ({ key, ids: [...ids].sort() }));
    }
  };
}

export function analyze(vehicles: Vehicles[], prototypes: Prototypes[]) {
  const total = metrics();
  const byGroup: Record<string, Metrics> = Object.fromEntries(groups.map(g => [g, metrics()]));
  const byCatalog: Record<string, Metrics> = {};
  const models = new Map<string, Set<string>>();
  const technical = metrics();
  const vehicleKeys = candidates(), prototypeKeys = candidates();
  const invalid: { article: string; path: string; ref: string }[] = [];
  const sourceIssues: string[] = [];
  for (const c of prototypes) {
    for (const p of c.prototypes) {
      if (models.has(p.id)) throw new Error("Duplicate prototype ID " + p.id);
      models.set(p.id, new Set());
      for (const label of [p.class, ...(p.aliases ?? [])]) {
        const key = label.toLowerCase().replace(/\s+/g, "");
        if (key) prototypeKeys.add(key, p.id);
      }
      for (const k of ["aliases", "axleFormula", "lengthMm", "weightTonnes", "vmaxKmh",
        "builtFrom", "builtTo", "eras", "railways", "silhouette"]) check(technical, k, p[k]);
      for (const k of ["widthMm", "heightMm"]) check(technical, k, p.appearance?.[k]);
      if (p.kind !== "CAR" && p.traction !== "NONE") {
        check(technical, "powerKw", p.powerKw);
        check(technical, "traction", p.traction);
      }
      const source = p.src && Object.hasOwn(c.sources, p.src);
      check(technical, "src", source || undefined);
      if (!source) sourceIssues.push(p.id);
    }
  }
  const functions = {
    total: 0, other: 0, missing: 0,
    review: [] as { article: string; unit: number; key: number; label: string; role?: string }[],
  };
  for (const c of vehicles) {
    const catalog = byCatalog[c.id] = metrics();
    for (const a of c.articles) {
      const units = a.units ?? [];
      // Count once per key, outside the per-group metrics loop.
      for (const [unit, u] of units.entries()) {
        for (const { key, label, role } of u.digital?.functions ?? []) {
          functions.total++;
          if (role === "OTHER") functions.other++;
          else if (!role) functions.missing++;
          else continue;
          functions.review.push({ article: a.id, unit, key, label, role });
        }
      }
      const types = new Set(units.map(u => group(a, u)));
      const type = types.size > 1 ? "Gemischt" : group(a, units[0]);
      const rows = [total, catalog, byGroup[type]];
      vehicleKeys.add(c.id + ":" + a.article.trim().toLowerCase(), a.id);
      if (a.ean) vehicleKeys.add("EAN " + a.ean, a.id);
      const source = a.src && Object.hasOwn(c.sources, a.src);
      if (!source) sourceIssues.push(a.id);
      for (const [path, key] of Object.entries(a.prov ?? {})) {
        if (!Object.hasOwn(c.sources, key)) sourceIssues.push(a.id + "." + path);
      }
      const refs = [a.prototypeRef, ...units.map(u => u.prototypeRef)];
      let valid = 0, unknown = 0;
      refs.forEach((ref, i) => {
        if (ref === undefined) return;
        const linked = models.get(ref);
        if (linked) {
          linked.add(a.id);
          valid++;
        } else {
          unknown++;
          invalid.push({ article: a.id, path: i ? "units[" + (i - 1) + "].prototypeRef" : "prototypeRef", ref });
        }
      });
      for (const m of rows) {
        m.articles++;
        m.units += units.length;
        m.validRefs += valid;
        m.invalidRefs += unknown;
        if (valid) m.linked++;
        else if (unknown) m.invalidOnly++;
        else m.withoutRef++;
        if (!source) m.missingSources++;
        if (Math.max(a.unitCount ?? 0, units.length) > 1) m.multipart++;
        if (!units.length) {
          m.unsplit++;
          for (const k of ["setLengthMm", "eras", "railways"]) check(m, k, a[k]);
        } else if ((a.unitCount ?? 0) > units.length || units.some(u => !present(u.lengthMm))) {
          m.partial++;
        }
        const railcars = units.filter(u => u.kind === "RAILCAR" && u.traction !== "NONE");
        if (units.length > 1 && railcars.some(u => u.powered !== false) &&
          !railcars.some(u => u.powered === true || u.digital)) check(m, "decoder", undefined);
        for (const u of units) {
          for (const k of ["lengthMm", "runningNumber", "minRadiusMm"]) check(m, k, u[k]);
          for (const k of ["eras", "railways"]) check(m, k, u[k] ?? a[k]);
          if (u.kind !== "CAR") check(m, "traction", u.traction);
          const driveCandidate = u.kind !== "CAR" && u.traction !== "NONE";
          if (driveCandidate || u.powered === true) {
            check(m, "powered", u.powered);
          }
          // A trainset need not have one decoder per coach.
          if (u.digital || u.powered === true || (driveCandidate && u.powered !== false &&
            (u.kind === "LOCO" || units.length === 1))) check(m, "decoder", u.digital?.decoder);
          if (u.digital?.decoder === "INSTALLED") check(m, "functions", u.digital.functions);
        }
      }
    }
  }
  const modelCounts = Object.fromEntries([...models].map(([id, ids]) => [id, ids.size]));
  return {
    total, byCatalog, byGroup, functions, invalid, sourceIssues, vehicleDuplicates: vehicleKeys.duplicates(),
    prototypes: {
      count: models.size, modelCounts, unlinked: Object.keys(modelCounts).filter(id => !modelCounts[id]),
      fields: technical.fields, duplicates: prototypeKeys.duplicates()
    }
  };
}
