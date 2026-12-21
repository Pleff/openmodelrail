import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { analyze, type Vehicles, type Prototypes } from "./quality.js";

const root = fileURLToPath(new URL("../../../", import.meta.url));
function read<T>(folder: string): T[] {
  const dir = path.join(root, "data", folder);
  return fs.readdirSync(dir).filter(f => f.endsWith(".omrail.json")).sort()
    .map(f => JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
}

const report = analyze(read<Vehicles>("vehicles"), read<Prototypes>("prototypes"));
const { total, byCatalog, byGroup, prototypes: p } = report;
const lines: string[] = [];
function table(headers: string[], rows: (string | number)[][]) {
  lines.push("", ...[headers, headers.map(() => "---"), ...rows]
    .map(row => "| " + row.join(" | ") + " |"), "");
}
function fields(metrics: typeof total["fields"]) {
  table(["Feld", "Anwendbar", "Vorhanden", "Fehlt"], Object.entries(metrics)
    .map(([k, v]) => [k, v.applicable, v.applicable - v.missing, v.missing]));
}

lines.push("# Datenqualität der Modell- und Vorbildkataloge", "",
  "Automatisch aus den Katalogen ermittelt. Die [Zählregeln](BASELINE.md) erläutern die Bezugsgrößen. Der [Prüfstand](STATUS.md) zeigt, welche Zuordnungen fachlich belegt sind.", "",
  "## Fahrzeugartikel", "",
  "Die Gruppen beziehen sich auf Artikel. Mehrteiler mit mehreren Fahrzeuggruppen stehen unter Gemischt. Die Spalte Teilweise zählt Artikel mit Einheiten und fehlenden Einzellängen oder unvollständiger Stückzahl.");
const rows: [string, typeof total][] = [["Gesamt", total], ...Object.entries(byCatalog), ...Object.entries(byGroup)];
table(["Gruppe", "Artikel", "Einheiten", "Mehrteilig", "Ohne Einheiten", "Teilweise", "Verknüpft", "Ohne Ref.", "Nur ungültig", "Ohne Quelle"],
  rows.map(([k, m]) => [k, m.articles, m.units, m.multipart, m.unsplit, m.partial, m.linked, m.withoutRef, m.invalidOnly, m.missingSources]));
lines.push("Gültige Verweise: " + total.validRefs + ". Ungültige Verweise: " + total.invalidRefs +
  ". Dublettengruppen: " + report.vehicleDuplicates.length + ".", "", "## Fahrzeugfelder");
fields(total.fields);
lines.push("### Fehlend / anwendbar nach Artikelgruppe");
table(["Feld", ...Object.keys(byGroup)], Object.keys(total.fields).map(k => [k, ...Object.values(byGroup).map(m => {
  const f = m.fields[k];
  return f ? f.missing + "/" + f.applicable : "–";
})]));
const { functions } = report;
lines.push("## Digitalfunktionen", "",
  `${functions.total} Funktionsbelegungen, davon ${functions.other} mit OTHER und ${functions.missing} ohne Rolle. ` +
  "Die [Prüfliste](report.json) unter `functions.review` enthält Artikel, Einheitenindex (ab 0), Taste und Originaltext.");
const labels = new Map<string, number>();
for (const { label } of functions.review) labels.set(label, (labels.get(label) ?? 0) + 1);
if (labels.size) table(["Offene Beschriftung", "Anzahl"], [...labels]
  .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "de"))
  .map(([label, count]) => [label.replaceAll("|", "\\|").replace(/[\r\n]+/g, " "), count]));
lines.push("## Vorbilder", "", p.count + " Baureihen, davon " + p.unlinked.length +
  " ohne Modell. Potenzielle Dublettengruppen: " + p.duplicates.length + ".");
fields(p.fields);
lines.push("## Prüfhinweise");
for (const d of [...report.vehicleDuplicates, ...p.duplicates]) lines.push("- " + d.key + " → " + d.ids.join(", "));
for (const i of report.invalid) lines.push("- " + i.article + " " + i.path + " → " + i.ref);
for (const id of report.sourceIssues) lines.push("- Quelle prüfen für " + id);
if (!p.duplicates.length && !report.vehicleDuplicates.length && !report.invalid.length && !report.sourceIssues.length)
  lines.push("", "Keine Schlüsselkonflikte oder fehlenden Quellverweise.");
lines.push("", "## Modellartikel je Vorbild");
table(["Vorbild", "Artikel"], Object.entries(p.modelCounts).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));

const output = path.join(root, "docs/data-quality");
fs.mkdirSync(output, { recursive: true });
fs.writeFileSync(path.join(output, "report.json"), JSON.stringify(report, null, 2) + "\n");
fs.writeFileSync(path.join(output, "REPORT.md"), lines.join("\n"));
