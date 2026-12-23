export type Lang = "de" | "en";

const DICT: Record<string, { de: string; en: string }> = {
  subtitle: {
    de: "Offene Datenbasis für Gleise, Fahrzeuge, Digitaltechnik & Anlagen",
    en: "Open data standard for tracks, rolling stock, digital hardware & layouts",
  },
  devBadge: {
    de: "In Entwicklung",
    en: "Under Development",
  },
  devBanner: {
    de: "In Entwicklung (Entwurf v0.1) – Schemas, Feldnamen und Datenstruktur können sich noch jederzeit ohne Vorankündigung ändern.",
    en: "Under Development (Draft v0.1) — Schemas, field names, and data structures are still evolving and may change without notice.",
  },
  reportMissing: { de: "Fehlenden Artikel vorschlagen", en: "Suggest missing item" },
  reportError: { de: "Fehler melden", en: "Report error" },
  copyJson: { de: "JSON kopieren", en: "Copy JSON" },
  copied: { de: "Kopiert!", en: "Copied!" },
  downloadJson: { de: "JSON", en: "JSON" },
  tabTracks: { de: "Gleise", en: "Tracks" },
  tabVehicles: { de: "Fahrzeuge", en: "Vehicles" },
  tabPrototypes: { de: "Vorbilder", en: "Prototypes" },
  tabSignals: { de: "Signale", en: "Signals" },
  tabDigital: { de: "Digital", en: "Digital" },
  signalModePrototypes: { de: "Vorbilder", en: "Prototypes" },
  signalModeArticles: { de: "Artikel", en: "Articles" },
  searchSignal: {
    de: "Signal, System, Artikel oder Hersteller suchen…",
    en: "Search signal, system, article or maker…",
  },
  allCountries: { de: "Alle Länder", en: "All countries" },
  allSignalSystems: { de: "Alle Signalsysteme", en: "All signal systems" },
  allConstructions: { de: "Alle Bauarten", en: "All constructions" },
  matchingSignalArticles: { de: "Passende Modellbahn-Artikel", en: "Matching model articles" },
  noMatchingSignalArticles: {
    de: "Keine passenden Signalartikel für diese Auswahl.",
    en: "No matching signal articles for this selection.",
  },
  viewSignalSystem: { de: "Vorbild-Signalsystem anzeigen", en: "View signal system" },
  signalAspects: { de: "Signalbilder", en: "Signal aspects" },
  signalPreviewHint: {
    de: "Signalbild anklicken zum Umschalten",
    en: "Click an aspect to switch",
  },
  digitalAll: { de: "Alle", en: "All" },
  digitalCommandStations: { de: "Zentralen", en: "Command stations" },
  digitalBoosters: { de: "Booster", en: "Boosters" },
  digitalFeedback: { de: "Rückmelder", en: "Feedback" },
  digitalLocoDecoders: { de: "Lokdecoder", en: "Loco decoders" },
  digitalAccessoryDecoders: { de: "Zubehördecoder", en: "Accessory decoders" },
  digitalTurnoutDrives: { de: "Weichenantriebe", en: "Turnout drives" },
  digitalReverseLoops: { de: "Kehrschleifen", en: "Reverse loops" },
  compatibleTurnoutDrives: { de: "Passende Weichenantriebe", en: "Compatible turnout drives" },
  systemSpecificDrives: { de: "Systemspezifisch", en: "System-specific" },
  universalDrives: { de: "Universelle Unterflurantriebe", en: "Universal under-table drives" },
  polarizedFrogHint: {
    de: "Herzstückpolarisierung empfohlen (POLARIZED)",
    en: "Frog polarization recommended (POLARIZED)",
  },
  searchDigital: {
    de: "Artikel, Hersteller, Bus oder Protokoll suchen…",
    en: "Search article, maker, bus or protocol…",
  },
  tabLayouts: { de: "Anlagen", en: "Layouts" },
  tabBacklog: { de: "Offene Artikel", en: "Open Items" },
  searchBacklog: {
    de: "Artikel, Name, Katalog oder fehlende Info suchen…",
    en: "Search article, name, catalog or needed info…",
  },
  allReasons: { de: "Alle Gründe", en: "All reasons" },
  allPriorities: { de: "Alle Prioritäten", en: "All priorities" },
  allStatuses: { de: "Alle Status", en: "All statuses" },
  backlogNeededInfo: { de: "Was zum Nachholen fehlt", en: "What is needed" },
  backlogKnownSpecs: { de: "Bereits bekannte Teilmaße", en: "Known partial dimensions" },
  backlogMeta: { de: "Artikel-Übersicht", en: "Item details" },
  backlogContribute: { de: "Maße / Quelle beisteuern", en: "Contribute specs / source" },
  backlogNewSystemBadge: { de: "Neuer Katalog", en: "New catalog" },
  reason_MISSING_SOURCE: { de: "Keine Quelle", en: "Missing source" },
  reason_MISSING_GEOMETRY: { de: "Geometrie fehlt", en: "Missing geometry" },
  reason_MISSING_SYSTEM: { de: "System fehlt", en: "Missing system" },
  reason_SET_OR_PART: { de: "Set / Teilstück", en: "Set / part" },
  reason_NEEDS_MEASUREMENT: { de: "Messung nötig", en: "Needs measurement" },
  priority_HIGH: { de: "Hoch", en: "High" },
  priority_MEDIUM: { de: "Mittel", en: "Medium" },
  priority_LOW: { de: "Niedrig", en: "Low" },
  status_OPEN: { de: "Offen", en: "Open" },
  status_BLOCKED: { de: "Blockiert", en: "Blocked" },
  status_OUT_OF_SCOPE: { de: "Kein Gleis / Ausgeschlossen", en: "Out of scope" },
  tabTools: { de: "Prüfen & Konvertieren", en: "Validate & Convert" },
  tabDocs: { de: "Format & Doku", en: "Format & Docs" },
  tabApi: { de: "API & KI", en: "API & AI" },
  searchTrack: {
    de: "Artikel, Name, Code oder Alias suchen…",
    en: "Search article, name, code or alias…",
  },
  searchVehicle: {
    de: "Artikel, EAN, Name oder Bahnverwaltung suchen…",
    en: "Search article, EAN, name or railway…",
  },
  searchPrototype: {
    de: "Baureihe, Alias, Name oder Bahnverwaltung suchen…",
    en: "Search class, alias, name or railway…",
  },
  allCatalogs: { de: "Alle Kataloge", en: "All catalogs" },
  allKinds: { de: "Alle Arten", en: "All kinds" },
  allCategories: { de: "Alle Gattungen", en: "All categories" },
  allTractions: { de: "Alle Antriebsarten", en: "All tractions" },
  allEras: { de: "Alle Epochen", en: "All eras" },
  allDigital: { de: "Alle Decoder-Typen", en: "All decoder types" },
  globalGaugeLabel: { de: "Spurweite", en: "Gauge" },
  allGauges: { de: "Alle Spurweiten", en: "All gauges" },
  resetGaugeFilter: { de: "Spurweiten-Filter zurücksetzen", en: "Reset gauge filter" },
  noItemsForGauge: {
    de: "Keine Einträge für Spurweite {gauge} vorhanden.",
    en: "No entries available for gauge {gauge}.",
  },
  unsplitSetNote: {
    de: "Unzerlegtes Set: Einzellängen sind noch nicht erfasst – gerne nachmessen und melden!",
    en: "Unsplit set: individual car lengths not yet recorded — feel free to measure and report!",
  },
  selectItem: { de: "Bitte links einen Eintrag auswählen.", en: "Select an item on the left." },
  noResults: { de: "Keine Treffer.", en: "No matching items." },
  truncatedHint: {
    de: "Zeige erste {n} von {total} Treffern – bitte Suche oder Filter eingrenzen.",
    en: "Showing first {n} of {total} results — refine search or filters.",
  },
  geometryState: { de: "Schaltzustand:", en: "State:" },
  parametric: { de: "Parametrische Maße", en: "Parametric dimensions" },
  electric: { de: "Elektrik & Funktion", en: "Electrical & features" },
  externalRefs: { de: "Fremdformat-Aliase & Codes", en: "External aliases & codes" },
  compatibility: { de: "Kompatibilität", en: "Compatibility" },
  units: { de: "Einheiten", en: "Units" },
  unitCountLabel: { de: "{n} Einheiten", en: "{n} units" },
  digitalFunctions: { de: "Digitalfunktionen", en: "Digital functions" },
  provenance: { de: "Quellen & Feld-Provenienz", en: "Sources & field provenance" },
  field: { de: "Feld", en: "Field" },
  source: { de: "Quelle", en: "Source" },
  role: { de: "Rolle", en: "Role" },
  label: { de: "Bezeichnung", en: "Label" },
  key: { de: "Taste", en: "Key" },
  selectLayout: { de: "Anlage wählen:", en: "Select layout:" },
  profiles: { de: "Profile", en: "Profiles" },
  digitalLayer: { de: "Digital-Ebene", en: "Digital layer" },
  trains: { de: "Züge", en: "Trains" },
  isolations: { de: "Trennstellen", en: "Isolations" },
  feeders: { de: "Einspeisungen", en: "Feeders" },
  blocks: { de: "Blöcke", en: "Blocks" },
  turnouts: { de: "Weichen", en: "Turnouts" },
  signals: { de: "Signale", en: "Signals" },
  levels: { de: "Ebenen", en: "Levels" },
  groups: { de: "Gruppen", en: "Groups" },
  heightPoints: { de: "Höhenpunkte", en: "Height points" },
  modelSection: { de: "Modelldaten", en: "Model data" },
  inheritedBadge: { de: "vom Vorbild", en: "from prototype" },
  scaledTargetShort: { de: "Soll {s}", en: "Ideal {s}" },
  prototypeSection: { de: "Vorbild-Referenz (1:1)", en: "Prototype reference (1:1)" },
  linkedModels: { de: "Verknüpfte Modelle", en: "Linked models" },
  noLinkedModels: {
    de: "Noch keine Modelle mit diesem Vorbild verknüpft.",
    en: "No models linked to this prototype yet.",
  },
  openInPrototypeCatalog: { de: "Im Vorbildkatalog öffnen", en: "Open in prototype catalog" },
  reportPrototypeError: { de: "Vorbild-Fehler melden", en: "Report prototype error" },
  lightingSection: { de: "Beleuchtung", en: "Lighting" },
  sourcesSection: { de: "Quellen", en: "Sources" },
  prototypeSilhouetteBadge: { de: "Vorbild-Silhouette", en: "Prototype silhouette" },
  genericSilhouetteBadge: { de: "Typ-Silhouette (generisch)", en: "Generic type silhouette" },
  prototypeProfileBadge: { de: "Vorbild-Profil", en: "Prototype profile" },
  genericProfileBadge: { de: "Typ-Profil (generisch)", en: "Generic type profile" },
  view2dElevation: { de: "2D Seitenriss", en: "2D Elevation" },
  view2dPlan: { de: "2D Draufsicht", en: "2D Plan" },
  viewCrossSection: { de: "Querschnitt", en: "Cross-section" },
  view3dModel: { de: "3D Modell", en: "3D Model" },
  crossSectionBadgeExact: { de: "Exakte Maße", en: "Exact dims" },
  crossSectionBadgeEst: { de: "NEM-Richtwerte", en: "NEM defaults" },
  badgeGauge: { de: "Spur", en: "Gauge" },
  badgeRail: { de: "Schiene", en: "Rail" },
  badgeBuildHeight: { de: "Aufbau", en: "Height" },
  railShapeVignoles: { de: "Vollprofil", en: "Solid rail" },
  railShapeHollow: { de: "Hohlprofil", en: "Hollow rail" },
  railShapeGrooved: { de: "Rillenschiene", en: "Grooved rail" },
  profileCrossSection: { de: "Gleisquerschnitt & Profil", en: "Track cross-section & profile" },
  clearanceLabel: { de: "Lichtraumprofil:", en: "Clearance:" },
  clearanceNone: { de: "Aus", en: "Off" },
  clearanceNem102: { de: "NEM 102", en: "NEM 102" },
  clearanceNmraClassic: { de: "NMRA Classic", en: "NMRA Classic" },
  clearanceNmraModern: { de: "NMRA Modern", en: "NMRA Modern" },
  autoRotate3d: { de: "Auto-Drehung", en: "Auto-rotate" },
  resetView3d: { de: "Reset", en: "Reset" },
  dragHint3d: { de: "Ziehen zum Drehen · Scrollen zum Zoomen", en: "Drag to orbit · Scroll to zoom" },
  webglFallback: { de: "WebGL ist in diesem Browser nicht verfügbar.", en: "WebGL is not available in this browser." },
  idealModelLength: { de: "Soll-Modelllänge (Vorbild / Maßstab)", en: "Ideal scaled length (prototype / scale)" },
  prototypeOverrideNote: {
    de: "Explizite Modellwerte oben überschreiben die Vorbilddaten.",
    en: "Explicit model fields above always override inherited prototype values.",
  },
  licenseNote: {
    de: "Daten: CC0 1.0 · Spec & Tools: MIT",
    en: "Data: CC0 1.0 · Spec & Tools: MIT",
  },
  reportTitle: { de: "Datenmeldung erstellen", en: "Create data report" },
  reportTitleMissing: { de: "Fehlenden Artikel vorschlagen", en: "Suggest missing article" },
  reportHint: {
    de: "Nur Fakten und Maße mit Beleg (keine Handelspreise, keine kopierten Werbetexte). Alle Daten stehen unter CC0 1.0.",
    en: "Facts and measurements with a source only (no retail prices or copied catalog prose). All data is CC0 1.0.",
  },
  repDomain: { de: "Bereich", en: "Domain" },
  repCatalog: { de: "Katalog", en: "Catalog" },
  repArticle: { de: "Artikelnummer / ID", en: "Article / ID" },
  repScale: { de: "Spurweite", en: "Scale" },
  repMaker: { de: "Hersteller", en: "Manufacturer" },
  repName: { de: "Bezeichnung", en: "Name" },
  repField: { de: "Feldpfad", en: "Field path" },
  repFieldSelect: { de: "Feld auswählen", en: "Select field" },
  repFieldCustom: { de: "Eigener Feldpfad", en: "Custom field path" },
  repFieldOtherOption: { de: "Anderes Feld (Freitext)…", en: "Other field (free text)…" },
  repActionNote: {
    de: "Öffnet ein vorausgefülltes Formular auf GitHub (oder kopiere/speichere die Meldung als JSON).",
    en: "Opens a pre-filled GitHub issue form (or copy/save the report as JSON).",
  },
  emptyValue: { de: "— (nicht gesetzt)", en: "— (not set)" },
  allRawJson: { de: "Alle Felder (vollständiges JSON)", en: "All fields (full JSON)" },
  reportThisField: { de: "Dieses Feld melden", en: "Report this field" },
  geometrySummary: {
    de: "Kanonische Geometrie (Ports & Pfade)",
    en: "Canonical geometry (ports & paths)",
  },
  specialFeatures: {
    de: "Besonderheiten (Flex / Ausgleich / Drehscheibe / Schiebebühne / Bettung)",
    en: "Special features (flex / adjustable / turntable / transfer table / ballast cut)",
  },
  structure: { de: "Bauwerk / Darstellung", en: "Structure / appearance" },
  documents: { de: "Dokumente & Verknüpfungen", en: "Documents & relations" },
  physics: { de: "Physik & Steuerung", en: "Physics & control" },
  repCurrent: { de: "Aktueller Wert", en: "Current value" },
  repProposed: { de: "Vorgeschlagener Wert", en: "Proposed value" },
  repSpecs: { de: "Bekannte Daten (Maße, Epoche, Digital …)", en: "Known specs (dimensions, era, digital …)" },
  repSourceType: { de: "Quellenart", en: "Source type" },
  repSourceTitle: { de: "Beleg / Quelle", en: "Source title" },
  repSourceUrl: { de: "Quellen-URL (optional)", en: "Source URL (optional)" },
  repComment: { de: "Bemerkung (optional)", en: "Notes (optional)" },
  openGithubIssue: { de: "GitHub-Issue öffnen", en: "Open GitHub issue" },
  copyReportJson: { de: "JSON kopieren", en: "Copy JSON" },
  downloadReportJson: { de: "JSON speichern", en: "Save JSON" },
  sendToServer: { de: "An Server senden", en: "Send to server" },
  sentOk: { de: "Meldung erfolgreich gesendet.", en: "Report sent successfully." },
  sentErr: { de: "Senden fehlgeschlagen: ", en: "Failed to send: " },
  toolsTitle: { de: "Prüfen & Konvertieren (im Browser)", en: "Validate & Convert (in browser)" },
  toolsIntro: {
    de: "Prüfe OpenModelRail-Dateien (*.omrail.json) oder AnyRail-OMRIF-Exporte (*.omrif) direkt lokal im Browser – nichts wird an einen Server hochgeladen.",
    en: "Validate OpenModelRail files (*.omrail.json) or AnyRail OMRIF exports (*.omrif) locally in your browser — nothing is uploaded.",
  },
  dropHint: {
    de: ".omrail.json oder .omrif hier ablegen (oder klicken)",
    en: "Drop .omrail.json or .omrif here (or click to browse)",
  },
  dropSub: {
    de: "Unterstützt OpenModelRail v0.1 (inkl. Bézier-Segmente) & offizielles OMRIF v1.0",
    en: "Supports OpenModelRail v0.1 (incl. Bézier segments) & official OMRIF v1.0",
  },
  toolsSamples: { de: "Beispiel laden:", en: "Load sample:" },
  sampleOmrif: { de: "AnyRail OMRIF v1.0 (mit Bézier & Brücke)", en: "AnyRail OMRIF v1.0 (Bézier & bridge)" },
  sampleLayout: { de: "Demo-Anlage (Spur N)", en: "Demo layout (N scale)" },
  sampleH0: { de: "H0 Märklin C-Gleis Weiche 24611", en: "H0 Märklin C-Track turnout 24611" },
  toolsValidateBtn: { de: "Prüfen & Vorschau", en: "Validate & Preview" },
  toolsClearBtn: { de: "Leeren", en: "Clear" },
  toolsValidOk: { de: "Gültig (0 Fehler)", en: "Valid (0 errors)" },
  toolsErrors: { de: "Fehler", en: "errors" },
  toolsUnknownFmt: {
    de: "Format nicht erkannt. Bitte eine gültige *.omrail.json- oder *.omrif-Datei laden.",
    en: "Unrecognized format. Please load a valid *.omrail.json or *.omrif file.",
  },
  toolsDownloadOmrail: { de: "Als .omrail.json speichern", en: "Download .omrail.json" },
  toolsDownloadOmrif: { de: "Als .omrif speichern", en: "Download .omrif" },
  toolsConvertedPreview: { de: "Konvertiertes JSON anzeigen", en: "Show converted JSON" },
};

let currentLang: Lang = "de";
try {
  const saved = localStorage.getItem("omrail-lang");
  if (saved === "de" || saved === "en") currentLang = saved;
} catch {
  // ignore storage errors
}

export function getLang(): Lang {
  return currentLang;
}

export function setLang(lang: Lang): void {
  currentLang = lang;
  try {
    localStorage.setItem("omrail-lang", lang);
  } catch {
    // ignore
  }
  document.documentElement.lang = lang;
}

export function t(key: string, vars?: Record<string, string | number>): string {
  const entry = DICT[key];
  let text = entry ? entry[currentLang] : key;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}

export function applyStaticTranslations(): void {
  document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(key);
  });
  document.querySelectorAll<HTMLInputElement>("[data-i18n-placeholder]").forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.placeholder = t(key);
  });
}
