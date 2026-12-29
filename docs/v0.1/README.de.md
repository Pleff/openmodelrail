# OpenModelRail (`omrail`) v0.1 – Format-Handbuch (Deutsch)

> [!WARNING]
> **In Entwicklung (Entwurf v0.1)** – Schemas, Feldnamen, Katalog-IDs und Datenstrukturen befinden sich noch im aktiven Umbau und **können sich jederzeit ohne Vorankündigung ändern**. Bitte noch nicht als stabile Produktiv-Schnittstelle verwenden.

Dieses Dokument bietet einen kompakten deutschen Einstieg in das offene Austauschformat **OpenModelRail (`omrail`) v0.1**. Die vollständigen Kapitel mit validierten JSON-Beispielen sind auf Englisch verfasst (damit internationale Entwickler und KI-Tools sie direkt nutzen können):

* **[Englische Gesamtübersicht](README.md)** – Aufbau, IDs, Koordinatensystem, Mehrsprachigkeit, Quellen & Erweiterungen
* **[1. Gleissysteme & Kompatibilität](tracks.md)** – Parametrische Maße, kanonische `ports`/`paths`/`states`, Bogenmathematik, Elektrik, Übergänge & offener Gleis-Backlog (`track-backlog`)
* **[2. Rollendes Material](vehicles.md)** – Explizite `units[]`, feste Verbände (`fixedConsist`), Digitalfunktionen (`F0..F68` mit semantischer `role`), `physics` sowie schlanke Provenienz (`src`, `certainty`, `productUrl`, `manualUrl`)
* **[3. Digital-Hardware & Signale](digital.md)** – Zentralen, Booster, Rückmelder, Decoder & CVs (mit Bitmasken & Bänken), Weichenantriebe (verknüpft mit Gleissystemen), Kehrschleifenmodule, Signalsysteme & Signalartikel
* **[4. Anlagenaustausch](layouts.md)** – Profile (`topology`, `digital`, `rolling-stock`, `scenery`, `construction`), Höhenmodell (`levels`, `heightPoints`, `portHeightsMm`), Gruppen (`groups`), Verbindungen, Blöcke, Signale, Fahrstraßen, Züge & universelle Szenerie (`terrain` mit `contours`/`heightGrid`, `buildings`, `roads`, `areas`)
* **[5. Vorbilddaten & Silhouetten](prototypes.md)** – Maßstabsunabhängige Vorbild-Baureihen (`axleFormula`, LüP, Vmax, Leistung, Baujahre), abstrakte SVG-Seitenansichten & `prototypeRef`-Verknüpfung (Modell überschreibt Vorbild)
* **[6. Bahngesellschaften & EVU](railways.md)** – Eindeutige `railway:<slug>`-IDs, `aliases`, mehrsprachige `shortName`/`name` (`i18n`), UIC-/VKM-Codes, Konzern-/Vorgängerbeziehungen & `railwayRefs`
* **[7. Modellbahn-Hersteller & Marken](manufacturers.md)** – Eindeutige `maker:<slug>`-IDs, `aliases`, Produktbereiche, NMRA-CV-8-Kennungen, Konzern-/Vorgängerbeziehungen & `makerRef`
* **[Fahrzeug-Details (2D/3D-Appearance)](vehicle-appearance.md)** – Optionale Detailfelder in `appearance` und `appearance.steam` (Kabinentender, Schornstein, Stromabnehmer, Dachlüfter usw.)

> Alle ```` ```json omrail-example ````-Blöcke in den englischen Kapiteln werden bei jedem Commit automatisch durch `tools/validate` gegen die JSON Schemas in [`spec/v0.1/`](../../spec/v0.1/) und die Geometrie-Invarianten geprüft.

## Das Wichtigste in 60 Sekunden

1. **4 Schichten:** *Common* (Grundlagen & Geometrie) → *Infrastruktur* (Gleise & Kompatibilität) → *Fahrzeuge & Digital-Hardware* → *Layout* (Anlagenaustausch).
2. **Globale IDs:** `<namespace>:<artikel>`, z. B. `n-minitrix:14954` oder `de-hv:system`. Eine einzelne Einheit eines Sets adressiert man mit `/n` (ab 1), z. B. `n-fleischmann:6260006/2`.
3. **Einheiten & Koordinaten:** Immer in **`mm`**, **`deg`**, **`km/h`**, **`g`**, **`mA`**. Mathematisches 2D-Koordinatensystem (`+x` rechts, `+y` oben, positive Winkel gegen den Uhrzeigersinn). Für SVG/Canvas: `svgY = -y`, Bogenrichtung `sweepFlag = sweepDeg >= 0 ? 0 : 1`.
4. **Doppelte Gleisgeometrie:** Jedes Gleisstück speichert sowohl **parametrische Werte** (für Pflege & Stücklisten) als auch **kanonische `ports`/`paths`/`states`** (Geraden, Kreisbögen und kubische Bézier-Kurven für Flex-/Übergangsgleise). Fremde Gleisplaner müssen also keine herstellerspezifischen Weichenformeln nachbauen.
5. **Explizite Fahrzeugeinheiten:** Es gibt **kein** `count`-Feld mehr. Ein 4-teiliger Triebzug besitzt genau **4 Einträge** in `units[]` (`fixedConsist: true`). Keine Handelspreise, kein `status`, kein `soldPerUnit` – reine technische Fakten unter **CC0 1.0**.
6. **Nachvollziehbarkeit:** Jede Datei führt ein schlankes Register gemeinsamer Quellen (`sources`, z. B. Kataloge, Standards, Datenbanken). Artikel verweisen über `src`, bewerten die Zuverlässigkeit per `certainty` und speichern artikelspezifische Links direkt als `productUrl` und `manualUrl`.
7. **Erweiterbarkeit:** Eigene App-Felder gehören sauber gekapselt in `"extensions": { "meine-app": { ... } }`, damit das Kernformat stabil bleibt.

Tipp: Im **[interaktiven OpenModelRail-Portal](https://pleff.github.io/openmodelrail/)** findest du unter **„Format & Doku“** eine grafische Darstellung des Koordinatensystems sowie alle Beispiele direkt zum Kopieren.

> Alle **> 600 Felder der 9 JSON-Schemas** (inkl. `manufacturer-catalog.schema.json`, `railway-catalog.schema.json`, `prototype-catalog.schema.json`, Querschnitts-, NMRA-/NEM- und Mehrschienen-Feldern) tragen zudem englische Inline-`description`s direkt in [`spec/v0.1/`](../../spec/v0.1/) und vollständige Feld-für-Feld-Referenztabellen in den jeweiligen Kapiteln – automatisch abgesichert durch einen Vollständigkeitstest in `tools/validate`.
