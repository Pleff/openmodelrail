import {
  resolveVehicleVisual,
  type ResolvedVehicleVisual,
  type ResolveVisualInput,
  type VehicleAppearance,
} from "./vehicle-appearance.js";

export interface SetUnitInput extends NonNullable<ResolveVisualInput["unit"]> {
  prototypeRef?: string;
  runningNumber?: string;
}

export interface SetArticleInput extends NonNullable<ResolveVisualInput["article"]> {
  id?: string;
  article?: string;
  prototypeRef?: string;
  setLengthMm?: number;
  units?: SetUnitInput[];
}

type SetPrototype = NonNullable<ResolveVisualInput["prototype"]> & { axleFormula?: string };

/** One drawable body of a set. Usually one unit; a multi-part railcar can cover several units. */
export interface VehicleSetPart<P extends SetPrototype = SetPrototype> {
  visual: ResolvedVehicleVisual;
  firstUnit: number;
  lastUnit: number;
  prototype?: P;
}

interface UnitRun<P> {
  first: number;
  count: number;
  prototype?: P;
  /** Prototype-scale length per unit as documented on unit or prototype. */
  nominal: number[];
}

function axleSections(p?: SetPrototype): number {
  return p?.axleFormula?.split("+").length ?? 1;
}

/** True when the prototype drawing itself already shows a train of several car bodies. */
function drawsSeveralCars(p: SetPrototype): boolean {
  const a = p.appearance;
  const bogies = a?.bogies?.length ?? 0;
  const wheels = a?.wheels?.length ?? 0;
  return Boolean(a?.articulated) || bogies > 2 || (bogies === 0 && axleSections(p) > 1 && wheels >= 2 * axleSections(p));
}

/** Relative positions of the car joints when one drawn body covers several units. */
function jointPositions(p: SetPrototype, cars: number): number[] {
  const windows = p.appearance?.windows ?? [];
  return Array.from({ length: cars - 1 }, (_, i) =>
    windows.length === cars ? (windows[i][1] + windows[i + 1][0]) / 2 : (i + 1) / cars
  );
}

/** Two bogies under every car, for sets that hold fewer or more cars than the prototype trainset. */
function runningGear(cars: number): Pick<VehicleAppearance, "bogies" | "wheels"> {
  const bogies = Array.from({ length: cars }, (_, i) =>
    [0.11, 0.74].map((p): [number, number] => [(i + p) / cars, (i + p + 0.15) / cars])
  ).flat();
  return {
    bogies,
    wheels: bogies.flatMap(([a, b]) => [0.2, 0.8].map((p) => ({ pos: a + (b - a) * p, diameterMm: 920 }))),
  };
}

const NOSE_REFERENCE_MM = 27000;

/**
 * Splits a set into the bodies to draw, front to rear in unit order.
 *
 * Some prototypes describe a complete trainset while the article lists its cars as separate units.
 * This is recognised by length (the units together are far shorter than the prototype taken once per unit)
 * or, without a documented length, by an axle formula with one section per unit.
 */
export function resolveVehicleSet<P extends SetPrototype>(
  article: SetArticleInput,
  scaleRatio: number | undefined,
  lookupPrototype: (id: string) => P | undefined,
  opts?: { scale?: string; gaugeMm?: number }
): VehicleSetPart<P>[] {
  const ratio = scaleRatio ?? 160;
  const scale = opts?.scale;
  const gaugeMm = opts?.gaugeMm;
  // A railcar set often names its trainset prototype on the motor car only.
  const refs = new Set((article.units ?? []).flatMap((u) => u.prototypeRef ?? []));
  const [soleRef] = refs;
  const soleProto = refs.size === 1 ? lookupPrototype(soleRef) : undefined;
  const trainRef =
    soleProto && drawsSeveralCars(soleProto) && article.units?.every((u) => u.kind === "RAILCAR") ? soleRef : undefined;
  const refOf = (u: SetUnitInput) => u.prototypeRef ?? article.prototypeRef ?? trainRef;
  const protoOf = (u: SetUnitInput) => {
    const ref = refOf(u);
    return ref ? lookupPrototype(ref) : undefined;
  };
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const setLength = article.setLengthMm ? article.setLengthMm * ratio : undefined;

  // Units without any documented length share what the set length leaves over.
  let units = article.units ?? [];
  const documented = units.map((u) => (u.lengthMm ? u.lengthMm * ratio : protoOf(u)?.lengthMm));
  const open = documented.filter((l) => l === undefined).length;
  if (setLength && open > 0) {
    const share = (setLength - sum(documented.map((l) => l ?? 0))) / open;
    if (share >= 1500 && share <= 45000) {
      units = units.map((u, i) => (documented[i] === undefined ? { ...u, lengthMm: share / ratio } : u));
    }
  }

  const runs: UnitRun<P>[] = [];
  let lastRef: string | undefined;
  units.forEach((u, i) => {
    const ref = refOf(u);
    const prototype = protoOf(u);
    const nominal = u.lengthMm
      ? u.lengthMm * ratio
      : resolveVehicleVisual({ prototype, unit: u, article, scale, scaleRatio, gaugeMm }).lengthMm;
    const run = runs.at(-1);
    if (run && prototype && ref === lastRef) {
      run.count++;
      run.nominal.push(nominal);
    } else {
      runs.push({ first: i, count: 1, prototype, nominal: [nominal] });
    }
    lastRef = ref;
  });

  const total = sum(runs.flatMap((r) => r.nominal));

  const parts: VehicleSetPart<P>[] = [];
  for (const run of runs) {
    const protoLength = run.prototype?.lengthMm;
    const runUnits = units.slice(run.first, run.first + run.count);
    let runLength: number | undefined;
    if (protoLength && run.count > 1) {
      if (runUnits.every((u) => u.lengthMm)) {
        runLength = sum(run.nominal);
      } else if (setLength && setLength < total * 0.8) {
        const asOneTrain = total - sum(run.nominal) + protoLength;
        if (run.count === units.length) runLength = setLength;
        else if (Math.abs(asOneTrain - setLength) < Math.abs(total - setLength)) runLength = protoLength;
      }
    }
    const isWholeTrain = Boolean(protoLength && runLength && runLength < protoLength * run.count * 0.7);
    const severalCars = Boolean(run.prototype && drawsSeveralCars(run.prototype));
    const oneSectionPerUnit =
      !protoLength && severalCars && run.count > 1 && axleSections(run.prototype) === run.count;

    let bodies = run.count;
    if (isWholeTrain && severalCars) {
      bodies = Math.min(run.count, Math.max(1, Math.round(runLength! / protoLength!)));
      if (run.count % bodies !== 0) bodies = 1;
    } else if (oneSectionPerUnit) {
      bodies = 1;
    }
    const unitsPerBody = run.count / bodies;
    // The drawing of a streamlined end car does not fit the cars between the two ends.
    const hasInnerCars = !severalCars && run.count > 2 && run.prototype?.appearance?.bodyStyle === "STREAMLINED";
    for (let b = 0; b < bodies; b++) {
      const firstUnit = run.first + b * unitsPerBody;
      const unit = units[firstUnit];
      let visual = resolveVehicleVisual({ prototype: run.prototype, unit, article, scale, scaleRatio, gaugeMm });
      let ownLength = visual.lengthMm;
      const sections = axleSections(run.prototype);
      const otherCarCount = sections > 1 && sections !== unitsPerBody && Boolean(runLength);
      if (unitsPerBody > 1) ownLength = otherCarCount ? runLength! / bodies : (protoLength ?? sum(run.nominal));
      else if (isWholeTrain) ownLength = runLength! / run.count;
      else if (unit.lengthMm && !protoLength) ownLength = unit.lengthMm * ratio;
      if (hasInnerCars && b > 0 && b < bodies - 1) {
        visual = {
          ...resolveVehicleVisual({
            unit: { kind: "CAR", category: "PASSENGER", lengthMm: ownLength / ratio },
            article: { name: article.name },
            scale,
            scaleRatio,
            gaugeMm,
          }),
          livery: visual.livery,
        };
      }
      if (unitsPerBody > 1) {
        const app = visual.appearance;
        visual = {
          ...visual,
          joints: jointPositions(run.prototype!, unitsPerBody),
          appearance: {
            ...app,
            ...(otherCarCount ? runningGear(unitsPerBody) : {}),
            frontSlope: (app.frontSlope ?? 0.05) * Math.min(1, NOSE_REFERENCE_MM / ownLength),
          },
        };
      }
      parts.push({
        visual: { ...visual, lengthMm: Math.max(1500, Math.round(ownLength)) },
        firstUnit,
        lastUnit: firstUnit + unitsPerBody - 1,
        prototype: run.prototype,
      });
    }
  }
  return parts;
}

export interface SingleArticleMatch<A> {
  article: A;
  sameRunningNumber: boolean;
}

function disjoint(a?: string[], b?: string[]): boolean {
  return Boolean(a?.length && b?.length) && !a!.some((x) => b!.includes(x));
}

/**
 * Individually sold articles of the same catalog that model the prototype of a set unit.
 *
 * The data does not record whether a set unit was also sold on its own, so this never claims the same model:
 * it only returns single-unit articles with the same prototype and no contradicting railway or era.
 */
export function findSingleArticles<A extends SetArticleInput & { id: string; article: string }>(
  articles: A[],
  set: SetArticleInput & { id: string },
  unit: SetUnitInput
): SingleArticleMatch<A>[] {
  const ref = unit.prototypeRef;
  if (!ref) return [];
  const railways = unit.railways ?? unit.railwayRefs ?? set.railways ?? set.railwayRefs;
  const eras = unit.eras ?? set.eras;
  return articles
    .filter((a) => {
      if (a.id === set.id || a.units?.length !== 1) return false;
      const u = a.units[0];
      return (
        (u.prototypeRef ?? a.prototypeRef) === ref &&
        !disjoint(railways, u.railways ?? u.railwayRefs ?? a.railways ?? a.railwayRefs) &&
        !disjoint(eras, u.eras ?? a.eras)
      );
    })
    .map((a) => ({
      article: a,
      sameRunningNumber: Boolean(unit.runningNumber) && a.units![0].runningNumber === unit.runningNumber,
    }))
    .sort(
      (x, y) =>
        Number(y.sameRunningNumber) - Number(x.sameRunningNumber) ||
        x.article.article.localeCompare(y.article.article, "en", { numeric: true })
    );
}
