# Arbeitsauftrag – Systematische Erhöhung der Datenqualität von OpenModelRail

## 1. Zielsetzung

Erhöhe die fachliche Qualität, Vollständigkeit und Konsistenz der
Datenbestände von OpenModelRail systematisch und möglichst selbstständig.

Repository: https://github.com/Pleff/openmodelrail

Die Formatversion bleibt vorerst bei 0.1.0.
Die Spezifikation befindet sich noch in der Entwicklung.

Ziel ist eine hochwertige, herstellerübergreifende Referenzdatenbank
für Gleisplanungssoftware, Modellbahnsteuerungen, Simulationen,
Fahrzeugverwaltungen und 3D-Visualisierungen.

Arbeite iterativ und direkt im Repository. Beschränke Dich nicht auf
eine Analyse oder Verbesserungsvorschläge. Setze die identifizierten
Verbesserungen tatsächlich um.

## 2. Ausgangszustand überprüfen

Prüfe zunächst den aktuellen Repository-Stand.

Insbesondere:

- Letzte GitHub-Actions-Läufe
- Lokale, noch nicht versionierte Dateien
- Vollständigkeit des zuletzt importierten Datenpakets
- Vorhandensein von rail-plus.omrail.json
- Auflösbarkeit sämtlicher prototypeRef-Verweise
- Konsistenz der bestehenden Tests mit dem aktuellen Datenbestand

Der zuletzt angestrebte Datenbestand umfasst:

- 2.885 Fahrzeugartikel
- 89 Vorbildbaureihen
- 843 Fahrzeugartikel mit Vorbildverknüpfung

Ermittle die tatsächlichen Zahlen selbstständig.

Behebe zunächst sämtliche bestehenden Validierungs- und Buildfehler.
Erhalte vorhandene fachlich korrekte Änderungen.

## 3. Grundsätze der Datenpflege

Folgende Grundsätze gelten für sämtliche Arbeitspakete:

- Keine erfundenen technischen Daten.
- Keine geschätzten Werte als bestätigte Fakten speichern.
- Unbekannte Werte dürfen fehlen.
- Fehlende Informationen sind besser als falsche Informationen.
- Vorhandene korrekte Informationen erhalten.
- Widersprüchliche Quellen dokumentieren und bewerten.
- Möglichst Primärquellen verwenden.
- Datenherkunft über sources, src, prov und certainty dokumentieren.
- Bestehende IDs möglichst stabil halten.
- Keine unnötigen Redundanzen erzeugen.
- Alle Änderungen müssen maschinell validierbar sein.
- Bestehende Schema- und Namenskonventionen berücksichtigen.
- Keine Herstellerbeschreibungen oder geschützten Abbildungen kopieren.
- Ausschließlich Sachinformationen, technische Daten und selbst
  erstellte Darstellungen übernehmen.

Datenqualität hat Vorrang vor der Anzahl der Datensätze.

## 4. Arbeitspaket A – Bestandsaufnahme und Qualitätsanalyse

Entwickle ein wiederverwendbares Werkzeug zur Analyse der Datenqualität.

Vorzugsweise unter:

tools/data-quality/

Verwende TypeScript und die bestehenden Projektkonventionen.

Ermittle mindestens:

### Fahrzeugkataloge

- Anzahl der Artikel
- Anzahl der einzelnen Fahrzeugeinheiten
- Anzahl mehrteiliger Artikel
- Anzahl unvollständig aufgeschlüsselter Sets
- Anzahl vorhandener Vorbildverknüpfungen
- Anzahl fehlender Vorbildverknüpfungen
- Anzahl unbekannter oder ungültiger Referenzen
- Anzahl fehlender Betriebsnummern
- Anzahl fehlender Längen
- Anzahl fehlender Epochen
- Anzahl fehlender Bahngesellschaften
- Anzahl fehlender Antriebsinformationen
- Anzahl fehlender Decoderinformationen
- Anzahl fehlender Funktionsbelegungen
- Anzahl fehlender Mindestradien
- Anzahl fehlender Quellen
- Anzahl potenzieller Dubletten

Unterscheide dabei zwischen:

- Lokomotiven
- Triebwagen
- Triebzügen
- Personenwagen
- Güterwagen
- Sonderfahrzeugen

Berücksichtige die fachliche Anwendbarkeit eines Feldes.

Ein gewöhnlicher Güterwagen benötigt beispielsweise keine
Motorleistungsangabe und keine Decoderfunktionen.

### Vorbildkataloge

Ermittle:

- Anzahl der Vorbilder
- Anzahl verknüpfter Modellartikel je Vorbild
- Vorbilder ohne zugeordnete Modelle
- Vollständigkeit technischer Informationen
- Fehlende alternative Baureihenbezeichnungen
- Fehlende Achsfolgen
- Fehlende Silhouetten
- Fehlende Quellen
- Potenzielle Dubletten

Erzeuge einen maschinenlesbaren JSON-Bericht und einen gut lesbaren
Markdown-Bericht.

Dokumentiere den Ausgangszustand vor den Datenänderungen.

## 5. Arbeitspaket B – Erweiterung der Vorbilddatenbank

Erhöhe die Anzahl der Referenzvorbilder erheblich.

Analysiere zunächst sämtliche vorhandenen Fahrzeugartikel ohne
Vorbildverknüpfung.

Gruppiere diese anhand von:

- Baureihenbezeichnung
- Gattungsbezeichnung
- Betriebsnummer
- Herstellerbezeichnung des Vorbilds
- Bahngesellschaft
- Einsatzland
- Epoche
- Traktionsart
- Fahrzeugbauart

Priorisiere Vorbilder, mit denen möglichst viele vorhandene
Fahrzeugartikel fachlich korrekt verknüpft werden können.

### Erste Zielgrößen

- Mindestens 150 Vorbilddatensätze
- Anschließend schrittweise Erweiterung auf 250 und mehr
- Mindestens 90 % Vorbildabdeckung bei eindeutig identifizierbaren
  Lokomotiven und Triebfahrzeugen

Diese Zielgrößen dürfen nicht durch ungesicherte Zuordnungen
erreicht werden.

### Länder und Bahngesellschaften

Berücksichtige insbesondere:

- Deutschland
- Schweiz
- Österreich
- Frankreich
- Niederlande
- Belgien
- Luxemburg
- Italien
- Tschechien
- Polen
- Ungarn
- Skandinavien
- Großbritannien
- USA

Orientiere Dich am tatsächlichen Modellbestand.

### Informationen je Vorbild

Ergänze, soweit fachlich sinnvoll und recherchierbar:

- Eindeutige ID
- Baureihenbezeichnung
- Alternative und historische Bezeichnungen
- Fahrzeugart
- Fahrzeugkategorie
- Traktionsart
- Achsfolge
- Länge über Puffer
- Breite
- Höhe
- Dienstmasse
- Leistung
- Höchstgeschwindigkeit
- Bauzeitraum
- Einsatzzeitraum
- Bahngesellschaften
- Epochen
- Hersteller des Vorbilds
- Wikidata-ID
- Erscheinungsbild
- Typische Farbgebung
- Quellen
- Verlässlichkeit der Angaben

Berücksichtige nur Felder, die im Schema vorgesehen sind.
Dokumentiere fachlich sinnvolle Schemaerweiterungen separat.

## 6. Arbeitspaket C – Historische Identitäten und Varianten

Untersuche die Beziehungen zwischen Baureihen, Umzeichnungen,
Unterbaureihen und technischen Varianten.

Beispiele:

- V 100 und Baureihen 211/212
- V 200 und Baureihen 220/221
- E 10 und Baureihe 110
- E 40 und Baureihe 140
- E 94 und Baureihen 194/254
- DR 243 und DB 143
- DR 132 und DB 232
- ÖBB 1116 und verwandte ES64U2-Ausführungen
- Siemens Vectron und nationale Varianten
- Bombardier TRAXX und deren Generationen

Unterscheide sorgfältig zwischen:

- Identischem Fahrzeug mit neuer Bezeichnung
- Technisch unterschiedlicher Unterbaureihe
- Modernisierung oder Umbau
- Gemeinsamer Fahrzeugfamilie
- Äußerlich ähnlichen, technisch unterschiedlichen Fahrzeugen

Vermeide sowohl unnötige Dubletten als auch fachlich falsche
Zusammenfassungen.

Bei technisch relevanten Unterschieden sind separate
Vorbilddatensätze vorzusehen.

Prüfe auch bestehende Vorbilddatensätze auf zu grobe
Zusammenfassungen.

## 7. Arbeitspaket D – Verknüpfung von Modellen und Vorbildern

Verknüpfe alle eindeutig identifizierbaren Modellfahrzeuge mit
ihren tatsächlichen Vorbildern.

Nutze dafür prototypeRef auf der fachlich richtigen Ebene.

Beachte insbesondere:

- Artikel mit nur einer Fahrzeugeinheit
- Mehrteilige Triebzüge
- Lokomotivsets
- Wagenpackungen
- Ergänzungssets
- Unterschiedliche Vorbilder innerhalb eines Sets
- Motorwagen
- Steuerwagen
- Beiwagen
- Doppeltraktionen

Eine Vorbildreferenz auf Artikelebene darf keine falschen
Eigenschaften auf einzelne Fahrzeugeinheiten übertragen.

Entwickle ein reproduzierbares Matching-Verfahren mit folgenden
Kategorien:

- Eindeutige Zuordnung
- Wahrscheinliche Zuordnung
- Mehrdeutige Zuordnung
- Keine Zuordnung möglich

Übernimm ausschließlich eindeutige oder durch zusätzliche Recherche
bestätigte Zuordnungen automatisch.

Erzeuge für alle verbleibenden Kandidaten eine separate Prüfliste
mit Begründung.

Vermeide rein numerisches Matching ohne fachlichen Kontext.

## 8. Arbeitspaket E – Validierung und Ergänzung der Fahrzeugartikel

Recherchiere die vorhandenen Modellartikel anhand ihrer konkreten
Herstellerartikelnummern.

Bearbeite zunächst die bestehenden Kataloge:

- Minitrix Spur N
- Fleischmann Spur N
- Märklin H0

Priorisiere Lokomotiven und Triebfahrzeuge, anschließend Personenwagen
und Güterwagen.

### Allgemeine Informationen

Prüfe und ergänze:

- Artikelnummer
- Hersteller
- Produktbezeichnung
- EAN
- Modellfamilie
- Betriebsnummer
- Bahngesellschaft
- Epoche
- Fahrzeugart
- Fahrzeugkategorie
- Vorbildreferenz
- Farbgebung
- Beschriftung

### Mechanische Eigenschaften

Prüfe und ergänze:

- Tatsächliche Modelllänge
- Modellbreite
- Modellhöhe
- Gewicht
- Mindestradius
- Achsanzahl
- Drehgestellabstand
- Überhänge
- Kupplung
- Kupplungsaufnahme
- Kurzkupplungskinematik
- Motorisierung
- Anzahl angetriebener Achsen
- Haftreifen
- Stromaufnahme
- Stromabnahmepunkte

### Elektrische und digitale Eigenschaften

Prüfe und ergänze:

- Analog- oder Digitalausführung
- Digitalschnittstelle
- Ab Werk eingebauter Decoder
- Decoderhersteller und Decodertyp
- Unterstützte Digitalprotokolle
- Soundausstattung
- Beleuchtung
- Lichtwechsel
- Schlussbeleuchtung
- Führerstandsbeleuchtung
- Innenbeleuchtung
- Fernlicht
- Rauchgenerator
- Digitalkupplung
- Weitere schaltbare Funktionen

### Funktionsbelegungen

Recherchiere insbesondere die originalen Bedienungsanleitungen.

Ergänze die tatsächliche werkseitige Belegung der Funktionstasten
einschließlich:

- F0 bis F68, soweit vorhanden
- Funktionsbezeichnung
- Semantische Funktionsrolle
- Moment- oder Dauerfunktion

Übertrage Funktionsbelegungen nicht ungeprüft zwischen verschiedenen
Artikelnummern oder Modellgenerationen.

Unterscheide konsequent zwischen serienmäßiger Ausstattung,
Vorbereitung zum Nachrüsten und optional erhältlichem Zubehör.

## 9. Arbeitspaket F – Mehrteilige Artikel und Fahrzeugsets

Untersuche sämtliche Artikel mit unsplitSet sowie alle Artikel,
deren Bezeichnung auf mehrere Fahrzeuge schließen lässt.

Recherchiere:

- Anzahl der enthaltenen Fahrzeuge
- Einzelne Fahrzeugtypen
- Reihenfolge ab Werk
- Individuelle Betriebsnummern
- Einzellängen
- Gesamtlänge
- Motorisierte Einheiten
- Steuerwagen und Beiwagen
- Decoderpositionen
- Elektrische Verbindungen zwischen den Einheiten
- Kupplungsarten
- Fest gekuppelte und trennbare Einheiten
- Zugehörige Ergänzungsartikel

Nutze die inzwischen vorhandenen Möglichkeiten des Datenformats
für teilweise bekannte Fahrzeugzusammenstellungen.

Eine bekannte Gesamtlänge darf nicht einer einzelnen Fahrzeugeinheit
zugeordnet werden.

Ein Set mit bekannter Zusammensetzung und unbekannten Einzellängen
soll soweit möglich trotzdem in seine individuellen Einheiten
aufgeschlüsselt werden.

## 10. Arbeitspaket G – Vorbilder von Personen- und Güterwagen

Beschränke die Vorbilddatenbank langfristig nicht auf Lokomotiven
und Triebwagen.

Erweitere sie um eindeutig identifizierbare Wagenbauarten.

Beispiele für Personenwagen:

- Donnerbüchsen
- Umbauwagen
- Silberlinge / n-Wagen
- Mitteleinstiegswagen
- UIC-X-Wagen
- Eurofima-Wagen
- IC-Wagen
- Doppelstockwagen
- Speisewagen
- Schlafwagen
- Gepäckwagen
- Steuerwagen

Beispiele für Güterwagen:

- G 10
- Gms 54
- Gbs
- Hbbillns
- Eaos
- Eanos
- Fals
- Falns
- Tds
- Rungenwagen
- Containertragwagen
- Kesselwagen
- Selbstentladewagen
- Kühlwagen

Unterscheide allgemeine Gattungen von konkreten Bauarten.

Eine allgemeine Bezeichnung wie "Kesselwagen" reicht nicht für
eine eindeutige Zuordnung zu einem technischen Vorbild.

Vermeide erfundene technische Standardwerte für große,
unterschiedliche Fahrzeuggruppen.

## 11. Arbeitspaket H – Erscheinungsbild und Visualisierung

Verbessere die Datenbasis für die spätere 2D- und 3D-Darstellung
der Fahrzeuge.

Ergänze soweit recherchierbar:

- Fahrzeugproportionen
- Aufbauform
- Dachform
- Fensteranordnung
- Türen
- Lüfter und Lüftergruppen
- Drehgestelle
- Radpositionen
- Raddurchmesser
- Angetriebene Achsen
- Stromabnehmer
- Führerstände
- Frontform
- Kessel und Tender bei Dampflokomotiven
- Grundfarben und Farbflächen

Erstelle für zusätzliche Vorbilder eigene abstrahierte
SVG-Silhouetten unter Verwendung des bestehenden Datenmodells.

Die Darstellungen sollen charakteristisch und proportional plausibel
sein.

Verwende technische Zeichnungen, Abmessungen und Produktbilder als
Recherchegrundlage. Kopiere keine fremden Grafiken.

Kennzeichne angenäherte Darstellungsparameter entsprechend ihrer
Verlässlichkeit.

## 12. Arbeitspaket I – Fachliche Plausibilitätsprüfungen

Erweitere den Validator um fachliche Prüfungen.

Untersuche insbesondere:

- Modelllänge im Verhältnis zu Vorbildlänge und Maßstab
- Unplausible Größenabweichungen
- Widersprüche zwischen Fahrzeugart und Traktionsart
- Widersprüche zwischen Modell und Vorbild
- Unplausible Höchstgeschwindigkeiten
- Unplausible Achsfolgen
- Unplausible Fahrzeuggewichte
- Unplausible Mindestradien
- Epochen und Bauzeiträume
- Historisch unplausible Bahngesellschaften
- Decoder ohne passendes Digitalprotokoll
- Soundfunktionen ohne entsprechende Ausstattung
- Doppelte Funktionstasten
- Ungültige Vorbildreferenzen
- Fehlende oder ungültige Quellen
- Doppelte Artikelnummern
- Doppelte Vorbilddatensätze
- Widersprüchliche Setlängen
- Widersprüchliche Angaben zur Motorisierung

Berücksichtige, dass Modellfahrzeuge verkürzt, technisch vereinfacht
oder bewusst abweichend ausgeführt sein können.

Unterscheide deshalb:

ERROR
    Eindeutiger struktureller oder logischer Fehler.

WARNING
    Fachlich auffällige Angabe, die überprüft werden sollte.

INFO
    Fehlende oder ergänzungsfähige Information.

Fachlich mögliche Sonderfälle dürfen nicht pauschal als Fehler
behandelt werden.

Halte offene Datenqualitätsbefunde von den blockierenden
Integritätsprüfungen der CI getrennt.

## 13. Arbeitspaket J – Redundanzen und Vererbung

Untersuche vorhandene Redundanzen zwischen:

- Vorbild
- Fahrzeugkatalog
- Artikel
- Fahrzeugeinheit
- Individuellem Fahrzeugexemplar

Definiere und dokumentiere die fachlichen Vererbungsregeln.

Modellspezifische Eigenschaften haben bei konkreten
Modellinformationen Vorrang.

Vorbildinformationen sollen nur dort redundant gespeichert werden,
wo eine fachliche Begründung oder eine tatsächliche Abweichung
vorliegt.

Insbesondere dürfen folgende Größen nicht verwechselt werden:

- Vorbildlänge und Modelllänge
- Vorbildgewicht und Modellgewicht
- Vorbildantrieb und Modellmotorisierung
- Vorbildhöchstgeschwindigkeit und gemessene Modellgeschwindigkeit
- Herstellerartikel und individuelles Fahrzeugexemplar

Entferne redundante Daten nur, wenn die Information durch die
Vererbung vollständig und eindeutig erhalten bleibt.

## 14. Quellenstrategie

Nutze öffentlich zugängliche Quellen in folgender Priorität:

1. Offizielle Produktseiten der Modellbahnhersteller
2. Originale Bedienungsanleitungen und Ersatzteillisten
3. Offizielle Neuheitenprospekte und Jahreskataloge
4. Technische Datenblätter der Vorbildhersteller
5. Eisenbahnverkehrsunternehmen und Bahngesellschaften
6. Eisenbahnmuseen und technische Archive
7. Spezialisierte Eisenbahn- und Modellbahndatenbanken
8. Wikidata und Wikipedia
9. Fachhändler
10. Fachforen und Community-Beiträge

Besonders relevante Quellen sind:

- maerklin.de
- trix.de
- fleischmann.de
- roco.cc
- piko.de
- dm-toys.de
- spurweite-n.de
- modellbahn-fokus.de
- bahn-galerie.de
- loco-info.com
- Siemens Mobility
- Stadler Rail
- ÖBB
- Deutsche Bahn
- SBB

Nutze mehrere unabhängige Quellen bei widersprüchlichen Angaben.

Verwende vorhandene Werkzeuge zur PDF-Auswertung und OCR, wenn
Bedienungsanleitungen oder Kataloge nicht direkt maschinenlesbar sind.

Speichere möglichst konkrete URLs, Dokumentbezeichnungen und
Seitenangaben.

Respektiere Zugriffsbeschränkungen, Nutzungsbedingungen und
angemessene Abrufraten.

## 15. Automatisierung und Wiederverwendbarkeit

Entwickle wiederverwendbare Werkzeuge für:

- Datenqualitätsanalyse
- Ermittlung fehlender Informationen
- Gruppierung ähnlicher Modellartikel
- Vorbild-Matching
- Erkennung von Dubletten
- Quellenverwaltung
- Extraktion strukturierter Informationen aus Herstellerunterlagen
- Konsistenzprüfungen
- Erstellung von Änderungsberichten

Bevorzuge deterministische und idempotente Verarbeitung.

Wiederholte Ausführung darf keine doppelten Einträge erzeugen oder
bereits bestätigte Informationen verschlechtern.

Lege temporäre Rechercheergebnisse und heruntergeladene Dokumente
außerhalb der veröffentlichten Referenzdaten ab.

## 16. Dokumentation und Fortschritt

Erstelle und pflege im Repository:

docs/data-quality/STATUS.md
docs/data-quality/BASELINE.md
docs/data-quality/CHANGELOG.md
docs/data-quality/OPEN_ISSUES.md
docs/data-quality/MATCHING_RULES.md
docs/data-quality/SOURCES.md
docs/data-quality/ROADMAP.md

Ergänze maschinenlesbare Datenqualitätsberichte.

Dokumentiere pro Arbeitsdurchlauf:

- Anzahl geprüfter Artikel
- Anzahl extern recherchierter Artikel
- Anzahl korrigierter Artikel
- Anzahl ergänzter Datenfelder
- Anzahl neuer Vorbilder
- Anzahl neuer Vorbildverknüpfungen
- Anzahl aufgeschlüsselter Fahrzeugsets
- Anzahl neuer Silhouetten
- Anzahl verbleibender Konflikte
- Anzahl fehlender Informationen
- Veränderung der Datenqualität gegenüber dem Ausgangszustand

Unterscheide in den Berichten ausdrücklich zwischen:

- Formal validiert
- Fachlich plausibilisiert
- Durch externe Quelle bestätigt
- Aus anderen Daten abgeleitet
- Noch ungeprüft

Ein vorhandener Feldwert gilt nicht automatisch als bestätigt.

## 17. Technische Qualitätssicherung

Führe nach jedem abgeschlossenen Arbeitspaket die relevanten
Projektprüfungen aus.

Insbesondere:

- JSON-Schema-Validierung
- Semantische Validierung
- Referenzintegrität
- TypeScript Typecheck
- Unit Tests
- Build-Site Tests
- Portal-Build
- Generierung der statischen API
- Prüfung des Suchindexes

Prüfe auch, ob neu hinzugefügte Katalogdateien tatsächlich von allen
Werkzeugen, Tests, dem Portal und der API berücksichtigt werden.

Ersetze ungeeignete fest codierte Kataloganzahlen in Tests durch
aussagekräftige Integritätsprüfungen, wo dies sinnvoll ist.

Schwäche keine Tests ab, um Fehler zu kaschieren.

Ergänze Regressionstests für neu entdeckte Probleme.

Stelle sicher, dass alle neu erzeugten Dateien von Git erfasst
werden.

## 18. Arbeitsweise

Arbeite selbstständig, iterativ und in überschaubaren,
fachlich zusammengehörenden Paketen.

Empfohlene Reihenfolge:

1. Aktuelle CI-Probleme und Referenzfehler beheben.
2. Datenqualitätsanalyse und Baseline erstellen.
3. Bestehende Vorbildverknüpfungen fachlich überprüfen.
4. Fehlende Vorbilder mit hoher Wiederverwendbarkeit ergänzen.
5. Eindeutige Vorbildverknüpfungen herstellen.
6. Minitrix-Triebfahrzeuge vollständig bearbeiten.
7. Fleischmann-Triebfahrzeuge vollständig bearbeiten.
8. Märklin-Triebfahrzeuge vollständig bearbeiten.
9. Mehrteilige Artikel aufschlüsseln.
10. Personenwagen bearbeiten.
11. Güterwagen bearbeiten.
12. Funktionsbelegungen und Decoderinformationen vertiefen.
13. Erscheinungsbilder und Silhouetten vervollständigen.
14. Abschließende Qualitätsanalyse und Dokumentation durchführen.

Erstelle sinnvolle, thematisch getrennte lokale Git-Commits.

Behalte bestehende Änderungen anderer Entwickler bei.

Ändere das Datenformat nur dort, wo es für die fachlich korrekte
Abbildung erforderlich ist. Dokumentiere größere notwendige
Schemaänderungen zunächst als Entscheidungsvorlage.

Arbeite nach Abschluss eines Pakets selbstständig am nächsten
weiter. Stelle nur dann Rückfragen, wenn eine tatsächliche
fachliche Entscheidung erforderlich ist.

Bei begrenztem Kontext oder begrenzter Ausführungszeit aktualisiere
die Fortschrittsdokumentation so, dass ein nachfolgender Codex-Lauf
die Arbeit unmittelbar fortsetzen kann.

## 19. Abschlusskriterien

Die Arbeit gilt erst dann als vollständig abgeschlossen, wenn:

- Alle bestehenden Fahrzeugartikel systematisch überprüft wurden.
- Alle eindeutig identifizierbaren Vorbilder verknüpft wurden.
- Verfügbare technische Informationen ergänzt wurden.
- Verbleibende Unsicherheiten dokumentiert sind.
- Sämtliche Referenzen gültig sind.
- Alle relevanten Tests erfolgreich durchlaufen.
- Portal und statische API den aktualisierten Datenbestand enthalten.
- Ein nachvollziehbarer Vorher-Nachher-Vergleich vorliegt.

Nicht recherchierbare oder nicht eindeutig bestimmbare Informationen
sind zulässige offene Punkte, sofern sie dokumentiert wurden.

Beginne jetzt mit der Umsetzung.