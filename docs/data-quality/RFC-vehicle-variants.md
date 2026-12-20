# RFC: Abwärtskompatible Varianten unter derselben Artikelnummer (`vehicle-catalog`)

- **Status:** Vorschlag (Pilot B – Arnold `2353`, keine Schemaänderung in v0.1 im Pilotlauf)
- **Bezug:** `spec/v0.1/vehicle-catalog.schema.json`, `tools/validate/src/validate.ts`
- **Anlass:** Mehrere Modellausführungen derselben Artikelnummer (z. B. Arnold `2353` mit `103 115-2` [1989–1994] und `103 170-2` [1994], wobei der Aufdruck `103 170-2` eine fehlerhafte Kontrollziffer gegenüber der Vorbildnummer `103 170-7` trägt).

## Problem im aktuellen Schema v0.1

1. `vehicleArticle` setzt `"additionalProperties": false` und kennt kein Feld für Produktions- oder Betriebsnummernvarianten unter derselben Artikelnummer.
2. `tools/validate/src/validate.ts` erzwingt strikt:
   - `id === "<catalog>:<article>"`
   - eindeutige `article`-Zeichenkette je Katalog.
3. `vehicleUnit` besitzt nur ein einzelnes Feld `runningNumber`. Ein fehlerhafter Modellaufdruck (`103 170-2`) lässt sich nicht sauber von der korrekten Vorbildnummer (`103 170-7`) trennen.

## Abwärtskompatibler Erweiterungsvorschlag (v0.1.x / v0.2)

### 1. Optionales `variants[]` auf `vehicleArticle`

Bestehende Artikel ohne `variants` bleiben vollständig gültig und behalten ihre stabile ID `<catalog>:<article>`.

```json
{
  "id": "n-arnold:2353",
  "article": "2353",
  "name": "Elektrolokomotive BR 103.1",
  "units": [
    {
      "prototypeRef": "de-rail:br-103",
      "kind": "LOCO",
      "traction": "ELECTRIC",
      "railways": ["DB"],
      "eras": ["IV"],
      "lengthMm": 122,
      "digital": { "decoder": "NONE", "sound": "NONE" },
      "lighting": { "headlights": "TRIPLE", "directional": true }
    }
  ],
  "variants": [
    {
      "variantId": "1989-1994-103-115-2",
      "releasePeriod": "1989–1994",
      "unitOverrides": [
        { "index": 0, "runningNumber": "103 115-2" }
      ],
      "src": "arnold-katalog-1989"
    },
    {
      "variantId": "1994-103-170-2",
      "releasePeriod": "1994",
      "unitOverrides": [
        {
          "index": 0,
          "runningNumber": "103 170-2",
          "prototypeRunningNumber": "103 170-7"
        }
      ],
      "note": "Kontrollziffer -2 auf dem Modell weicht von Vorbildnummer 103 170-7 ab.",
      "src": "spurweite-n-arnold-2353"
    }
  ],
  "src": "spurweite-n-arnold-2353"
}
```

### 2. Optionales `prototypeRunningNumber` auf `vehicleUnit` (und `unitOverrides`)

- `runningNumber` bleibt per Definition der **tatsächlich auf dem Modell aufgedruckte Text** (fehlerhafte Drucke werden nicht stillschweigend „korrigiert“).
- `prototypeRunningNumber` (optional) dokumentiert die **historisch korrekte Vorbildnummer**, wenn sie vom Modellaufdruck abweicht, inkl. eigener Quellenreferenz in `prov`.

### 3. Validierungs- und Abgrenzungsregeln

- `article` bleibt strikt eine **Zeichenkette** (Präfixe wie `"HN"` und führende Nullen bleiben erhalten: `"2353"` ≠ `"HN2353"`, `"032204"` ≠ `"32204"`).
- `variantId` muss innerhalb eines Artikels eindeutig sein (`^[a-z0-9][a-z0-9._-]*$`).
- **Kein Ersatz für eigene Artikelnummern:** Modelle mit unterschiedlicher Artikelnummer (z. B. Roco `64740` vs. `64739` oder Arnold `2353` vs. `82353`) bleiben zwingend getrennte `vehicleArticle`-Einträge.
- **Zählregeln (`tools/data-quality` / `tools/ingest`):** Eindeutige `articles` und `variants` werden immer getrennt ausgewiesen.

## Nächste Schritte für Pilot B

1. Zweitbeleg für Arnold `2353` beschaffen (Arnold-Katalog 1989–1994 oder Ersatzteilblatt 2350/2351/2353/2354).
2. RFC abnehmen und optional `variants[]` + `prototypeRunningNumber` in `spec/v0.1/vehicle-catalog.schema.json`, `tools/validate/src/validate.ts`, `tools/data-quality/src/quality.ts` und Portal-Detailansicht ergänzen.
3. Erst danach `data/vehicles/n-arnold.omrail.json` mit `n-arnold:2353` und beiden Varianten anlegen.
