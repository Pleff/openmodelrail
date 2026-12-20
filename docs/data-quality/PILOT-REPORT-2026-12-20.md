# Pilotbericht – Erschließung historischer Gleise & Fahrzeuge (2026-12-20)

- **Basis-Commit:** `e9a17e8`
- **Werkzeugversionen:** Node `v24.17.0`, npm `11.13.0`
- **Modus:** Lokal (kein Push, keine Veröffentlichung, keine Schemaänderung in v0.1, keine Änderung an Astras offenen Arbeitsbaum-Dateien)
- **GitHub Actions:** **nicht remote ausgeführt** (alle Prüfungen lokal als Entsprechung zu `.github/workflows/validate.yml` ausgeführt)

## 1. Kennzahlen (Vorher / Nachher)

| Kennzahl | Vorher | Nachher | Ausgewerteter Umfang & Erklärung |
| --- | ---: | ---: | --- |
| Eindeutige Gleisartikel | 698 | 708 | 17 → 18 Gleissysteme in `data/tracks/` (+10 neue Artikel in `h0-maerklin-m`, 0 entfernt) |
| Fahrzeugartikel und separat Varianten | 2885 / 0 | 2885 / 0 | 3 Fahrzeugkataloge (`h0-maerklin`, `n-fleischmann`, `n-minitrix`), 3661 Einheiten (`units`). Schema v0.1 hat noch kein `variants[]`-Feld → 0 explizite Varianten |
| Fehlende Funktionsmaße | Gleise: 41 / Fahrzeuge: s. u. | Gleise: 41 / Fahrzeuge: s. u. | Gleise: fehlende `parametric`-Kernmaße je Gleistyp (`h0-maerklin-m`: 0 fehlend). Fahrzeuge (`tools/data-quality`): `lengthMm` 4, `minRadiusMm` 3216, `runningNumber` 3162, `powered` 992, `decoder` 11 (unverändert) |
| Ungültige Geometrien und Verweise | 0 | 0 | `checkTrackGeometry`: 0 Fehler; `mirrorRef`: 0 Fehler; `prototypeRef`: 0 Fehler; fehlende `src`/`prov`: 0 |
| Ungeklärte Quellenkonflikte | nicht ermittelt | 0 (in Pilot A/B) | Pilot A: XTrackCAD-Rundungsdrift (`24.299°`/`5.717°` vs. Märklin `24° 17'`/`5° 43'`) und unbelegte 3-Segment-Weichenzerlegung zugunsten der Märklin-Primärquelle geklärt. Pilot B: 0 ungeklärte Konflikte, aber fehlender Zweitbeleg (`PROVISIONAL`). Gesamtbestand älterer Kataloge: nicht ermittelt |
| Unerwartet im Paket fehlende IDs | 0 | 0 | Exakter Mengenvergleich `data/` vs. `dist/api/v0.1/` vs. `dist/data/search-index.json` für alle Gleise, Fahrzeuge und Vorbilder |

## 2. ID-Mengenvergleich (Vorher → Nachher)

- **Gleise:** `698 → 708` (**+10 / -0**)
  - Hinzugekommen: `h0-maerklin-m:5100`, `h0-maerklin-m:5101`, `h0-maerklin-m:5102`, `h0-maerklin-m:5106`, `h0-maerklin-m:5200`, `h0-maerklin-m:5201`, `h0-maerklin-m:5203`, `h0-maerklin-m:5204`, `h0-maerklin-m:5205`, `h0-maerklin-m:5206`
  - Entfallen: **keine**
- **Fahrzeuge:** `2885 → 2885` (**+0 / -0**)
- **Vorbilder:** `143 → 143` (**+0 / -0**)
- **Alle 10 Pilot-A-IDs in `dist/api/v0.1/tracks/h0-maerklin-m.omrail.json` und `dist/data/search-index.json` vorhanden:** `Missing in API: []`, `Missing in search: []`.

## 3. Pilot A – Märklin M-Gleis H0 (`h0-maerklin-m`)

- **Belegliste:** [pilot-a-maerklin-m.evidence.json](evidence/pilot-a-maerklin-m.evidence.json)
- **Erzeugte Daten:** `data/tracks/h0-maerklin-m.omrail.json` (10 belegte Artikel) + `h0-maerklin-c ↔ h0-maerklin-m` Adapter-Eintrag (`24951`) in `data/tracks/h0-compatibility.omrail.json`.
- **Quellen & Lizenzprüfung:**
  - Primär: `maerklin.de` Produktdatenbank (Gesamtprogramm 2000/2001) für alle 10 Einzelartikel (`5106`, `5100`, `5101`, `5102`, `5200`, `5201`, `5205`, `5206`, `5203`, `5204`).
  - Sekundär (unabhängig): `3rail Wiki` (`M-Rail_Componenten`).
  - Sekundär (GPL v2, **nur technischer Abgleich**, keine Daten/Grafiken kopiert): XTrackCAD `HO-Marklin M-Track.xtp` (Nachfolger von `mrklnhom.xtp`, Dave Bullis 2005-12-07) und `mrkhomde.xtp` (v1.5, jruppert 2015-03-24). Beide teilen dieselbe Ursprungslinie (zählen als **eine** Quelle). `mrkholde.xtp` (Modellgleis 3600) wurde sauber getrennt und ausgeschlossen.
  - Set-Abgrenzung: `5202` ist das Weichenpaar (`5203` + `5204`), nicht als eigenes Gleis dupliziert (in `externalRefs.legacySet` referenziert).
- **Geometrie-Verkettung (Toleranz 0,5 mm / 0,1°):**
  - `12 × 5100`: `posErr = 0 mm`, `headingErr = 0°`, Durchmesser `720.0 mm` (`err = 0 mm`)
  - `12 × 5200`: `posErr = 0 mm`, `headingErr = 0°`, Durchmesser `874.8 mm` (`err = 0 mm`)
  - `2 × 5101 == 5100`: `posErr = 0.000001 mm`, `headingErr = 0°`
  - `4 × 5102 == 5100`: `posErr = 0.000001 mm`, `headingErr = 0°`
  - `2 × 5201 == 5200`: `posErr = 0.000001 mm`, `headingErr = 0°`
  - `5205 + 5206 == 5200`: `posErr = 0.000002 mm`, `headingErr = 0°`
  - `5203 + 5206` (Links): `end = (359.760822, 77.39973) mm`, Parallelversatz-Fehler `0.00027 mm` (Soll `77.4 mm`), `headingErr = 0°`
  - `5204 + 5206` (Rechts): `end = (359.760822, -77.399729) mm`, Parallelversatz-Fehler `0.000271 mm`, `headingErr = 0°`
  - Hinweis: Reines Bogenmodell nach Märklin („Bogen entspricht 5206“); Sehne `X = 179.88 mm` (`0.12 mm` kürzer als `180 mm`).

## 4. Pilot B – Arnold `2353` & Gegenbeispiel Roco `64740` / `64739`

- **Belegliste:** [pilot-b-arnold-2353.evidence.json](evidence/pilot-b-arnold-2353.evidence.json)
- **Schema-Vorschlag:** [RFC-vehicle-variants.md](RFC-vehicle-variants.md)
- **Entscheidung im Pilotlauf:** bewusst **nicht** in `data/vehicles/` übernommen, weil (1) nur ein direkt abrufbarer Sekundärbeleg vorliegt (`spurweite-n.de`, ID `453095110`, Status `PROVISIONAL`) und (2) Schema v0.1 noch kein `variants[]`-Feld sowie keine Trennung von Modellaufdruck und Vorbildnummer unterstützt.
- **Befunde:**
  - `Arnold "2353"` (String-Key, strikt getrennt von Hornby-Arnold `"HN2353"` RENFE 591 und Digitalvariante `"82353"`):
    - Ausführung 1989–1994: `103 115-2` (UIC-Prüfziffer gültig).
    - Ausführung 1994: Modellaufdruck `103 170-2` (UIC-Prüfziffer **ungültig**, Soll-Vorbildnummer `103 170-7`).
    - LüP `122 mm` (Soll 1:160 aus `de-rail:br-103`: `121.875 mm`). Kein Mindestradius abgeleitet.
  - Gegenbeispiel Roco `64740` (EAN `9005033647407`) und `64739` (EAN `9005033647391`): zwei getrennte Artikelnummern → bleiben zwei getrennte Artikel.

## 5. Fehlende / blockierte Direktzugriffe

- `modellbahn-fokus.de` (`64740`): **HTTP 403** beim Direktabruf.
- `roco.cc` (`64740`, `64739`): **HTTP 403** beim Direktabruf.
- `modellbau-wiki.de` (`SBB-Einheitswagen_IV`): **HTTP 401** beim Direktabruf.
- `spur-n-datenbank.de` (`cb_ergebnis.php`): lieferte leere Ergebnistabelle (session-/formulargebunden).
- Zeitgenössische **Arnold-Kataloge (1989–1994)** / Ersatzteilblatt `2350/2351/2353/2354`: nicht als direkt abrufbares PDF verfügbar.

## 6. Ausgeführte Befehle & Testergebnisse (alle lokal, Exit 0)

| Paket | Befehle | Ergebnis |
| --- | --- | --- |
| `tools/validate` | `typecheck`, `test`, `validate` | **39/39 Tests bestanden**, 31 Dateien, **0 Fehler, 0 Warnungen** |
| `tools/omrif-convert` | `typecheck`, `test` | **7/7 Tests bestanden** |
| `tools/data-quality` | `typecheck`, `test` | **4/4 Tests bestanden** |
| `tools/ingest` | `typecheck`, `test`, `pilot-a --apply` (2×), `audit --compare` | **5/5 Tests bestanden**, 2. Lauf idempotent (`No changes (idempotent).`) |
| `tools/build-site` | `build` (2×), `typecheck`, `test` | **7/7 Tests bestanden**, Hashes von `index.json` (ohne `generatedAt`), `search-index.json` und `h0-maerklin-m.omrail.json` identisch |

## 7. Priorisierte nächste Charge

1. **Märklin H0 M-Gleis vervollständigen (`h0-maerklin-m`):** restliche Geraden (`5107`–`5110`, `5129`, `5208`, `5210`), Normal-/Industriekreis-Weichen (`5118`/`5119`, `5138`/`5139`), Kreuzungen/DKW/Dreiwegweiche (`5114`, `5128`, `5207`, `5211`, `5214`, `5215`) und `buildHeightMm` — aussichtsreichste Fundstellen: `maerklin.de` (Gesamtprogramm 2000/2001) + `3rail Wiki` + Katalogarchive (Nordheide / Conrad Antiquario).
2. **Arnold N Gleissystem (`n-arnold`):** 70 bereits in `docs/data-quality/OFFENE-ARTIKEL-2026-12-20.md` gelistete Artikel (vor/ab 1995) — aussichtsreichste Fundstellen: `1zu160.net`, `hpw-modellbahn.de`, historische Arnold-Kataloge.
3. **Arnold N Fahrzeuge (nach Schema-RFC):** Zweitbeleg für `2353` (Ersatzteilblatt/Katalog) und Umsetzung von `variants[]` + `prototypeRunningNumber`.
4. **Fleischmann H0 Modell-/Profigleis, Roco GeoLINE, Zeuke/BTTB TT:** nach denselben Beleg- und Verkettungsregeln über `tools/ingest`.
