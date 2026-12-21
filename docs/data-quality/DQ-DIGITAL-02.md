# DQ-DIGITAL-02 · Minitrix-Funktionstabellen

Stand 21.12.2026 · Format 0.1.0 · Vergleich mit 02c99ba

## Umfang

Alle 119 Minitrix-Artikel aus der ersten Prüfliste wurden bearbeitet. Für 117 Artikel liegen 2.922 explizit nummerierte DCC-Belegungen vor. Bei [16105](https://www.trix.de/de/produkte/details/article/16105) und [16403](https://www.trix.de/de/produkte/details/article/16403) blieb nur die Produkttabelle. Sie nennt jeweils elf besondere Soundfunktionen ohne genauere Bedeutung. Die Direktsteuerung dieser beiden Modelle wurde korrigiert.

| Gesamter Katalogbestand | DQ-DIGITAL | DQ-DIGITAL-02 |
| --- | ---: | ---: |
| Funktionsbelegungen | 3.496 | 3.619 |
| Spezifische Rollen | 3.173 | 3.577 |
| OTHER | 323 | 42 |
| Ohne Rollenangabe | 0 | 0 |
| Artikel mit OTHER | 119 | 18 |
| Rollen im Schema | 66 | 82 |
| Bezeichnungen im Wörterbuch | 157 | 293 |

Bei übereinstimmenden Artikel- und Tastennummern änderten sich 891 Rollen und 1.361 Beschriftungen. 137 Belegungen kamen hinzu. 14 Positionen aus den Produktlisten wurden nach dem Abgleich mit den Betriebsanleitungen nicht übernommen. Die Zählung bezieht sich auf Schlüssel und sagt bei verschobenen Listen nichts über die Anzahl zusätzlicher physischer Funktionen aus.

Von 323 ursprünglichen OTHER-Positionen erhielten 288 eine konkrete Rolle. Fünf standen auf nicht bestätigten Tasten, 30 bleiben unter derselben Taste offen. Zwölf neue oder korrigierte Belegungen benötigen ebenfalls OTHER. Die [aktuelle Prüfliste](report.json) unter `functions.review` enthält alle 42 Fälle.

## Entscheidungsregeln

- Artikelnummer auf dem Titelblatt prüfen. Bei mehreren Downloads die Bedienungsanleitung mit der Funktionstabelle auswählen. 16681 verwies zuvor auf eine technische Kurzanleitung, 16343 auf eine andere Sprachfassung. Beide Links bleiben erhalten. Für 16445 wurde die Betriebsanleitung ergänzt.
- Die belegte F-Nummer der DCC-Spalte hat Vorrang vor der Position eines Symbols auf der Produktseite. Die Auswertung berücksichtigt zwei Tabellenspalten, Bereiche, Fußnoten, leere Tasten und abweichende SX-Belegungen. F0 zusammen mit F6 ist eine Bedingung für F6. Kombinationen erzeugen keine zusätzliche Taste. Kurztexte fassen die Funktionen in eigenen Worten zusammen.
- Bei 16482 umfasst die Bahnhofsansage F16 bis F20. 16343 hat Maschinenraumlicht auf F1 und Führerstandslicht auf F5. 16240, 16248 und 16249 unterscheiden die Lüftergeräusche für Elektro- und Dieselbetrieb. 16681 hat bei F19 ein Stromabnehmergeräusch. Bei 16345 ist F29 eine Bewegung mit Ton.
- Bei allgemeinen Schaffnergeräuschen wurden spezifischere, passende Texte der Produktlisten beibehalten, etwa bei [16016](https://www.trix.de/de/produkte/details/article/16016), [16143](https://www.trix.de/de/produkte/details/article/16143) und [16445](https://www.trix.de/de/produkte/details/article/16445). Die Links im Quellenregister bleiben erhalten. Feldquelle der vollständigen Liste ist die jeweilige Betriebsanleitung.
- Eine nicht näher bestimmte Ansage bleibt ANNOUNCEMENT. Aus einem Signalton folgt kein bestimmtes Horn. Die [Rollenbeschreibung](../v0.1/vehicles.md#decoder-function-roles) unterscheidet außerdem Lichtmuster, Bremsgeräusche und Wartungsvorgänge. Frühere Rollen bleiben gültig. Ältere Validatoren mit festem Enum benötigen das aktualisierte Schema.

## Abweichungen zur Produktreihenfolge

Die folgende Liste bewahrt die früheren Zuordnungen zur Nachprüfung. Fehlende Einträge in der Anleitung belegen keine technisch gesperrte Taste.

| Artikel | Frühere Position | Grund für die Änderung |
| --- | --- | --- |
| 16085, 16724, 16727 | F3 Rangiergang | Tabelle zeigt einen Strich. Direktsteuerung auf F4. |
| 16240, 16248, 16249 | F28 Geräuschfunktion | Die Tabelle endet bei F27. |
| 16293 | F5 und F7 Sonderfunktion | Keine Einzelbelegung in der Tabelle. |
| 16297 | F5 Bremsenquietschen aus, F7 Spitzenlicht vorn aus | Leere Zeilen. Die Funktionen liegen auf F9 und F8. |
| 16482 | F21 Zugansage | Der letzte dokumentierte Bereich endet bei F20. |
| 16952 | F10 Kompressor | Tabelle zeigt einen Strich. |
| 16957 | F12 Bahnhofsansage, F13 Zugansage | Die Tabelle springt von F11 zu F14. |

## Weiter offen

22 Einträge bei 16105 und 16403 benötigen eine genauere Quelle. Bei 20 weiteren Belegungen ist die Wirkung beschrieben, aber es gibt keine passende Einzelrolle. Dazu gehören Geräuschfolgen mit Innenbeleuchtung. Für 16981 und 16982 sind die Funktionen am bisherigen zentralen Eintrag erfasst. Die Anleitung zu 16982 unterscheidet zwei Decoder und weist F14 und F17 dem Steuerwagen zu. Die physische Aufteilung ist im Rahmen von DQ-02 zu klären. Keine Einzellängen oder Decoder wurden aus der Funktionsliste geschätzt.

## Prüfstand

Node.js 22.24.0, alle Typechecks, 44 Validator-, sieben Konverter-, neun Build- und sechs Analyse-Tests. Die fünf zusätzlichen Importtests bestanden in der isolierten Git-Kopie mit LF. Der bekannte CRLF-Unterschied der lokalen Gleisdatei bleibt unverändert. Java-Exporter und Wörterbuchtest bestanden. Ein weiterer Aufruf von `npm run functions` meldete null Änderungen. Beide Builds lieferten die geprüften 24 Kataloge und das aktualisierte Schema. Artikelzahl, Vorbildverweise und sämtliche Berichtswerte außerhalb der Funktionsauswertung blieben gleich.

## Herstellerbelege

Die Links führen zu den geprüften Tabellenseiten. Bei Lücken sind die belegten Bereiche einzeln aufgeführt.

| Artikel | Seite | DCC-Tasten | Anzahl |
| --- | ---: | --- | ---: |
| [16011](https://static.maerklin.de/damcontent/01/de/01ded7639892366583acc67398abe6551556169346.pdf#page=7) | 7 | F0–F21 | 22 |
| [16016](https://static.maerklin.de/damcontent/e0/74/e074aa67ee49d06dafdadc9ecc99688a1666260575.pdf#page=8) | 8 | F0–F29 | 30 |
| [16017](https://static.maerklin.de/damcontent/42/28/42281e5cd4c64191f5ec2305e782dd571722327632.pdf#page=6) | 6 | F0–F29 | 30 |
| [16026](https://static.maerklin.de/damcontent/0f/6c/0f6c0917dbd3d98a0441282d0459128a1676551010.pdf#page=8) | 8 | F0–F28 | 29 |
| [16027](https://static.maerklin.de/damcontent/ca/6d/ca6d4565263e10545353fc1d2fe8bd381736836368.pdf#page=6) | 6 | F0–F28 | 29 |
| [16031](https://static.maerklin.de/damcontent/0c/68/0c689898ca31baeccec6d4832605bf2c1560956119.pdf#page=7) | 7 | F0–F21 | 22 |
| [16032](https://static.maerklin.de/damcontent/e9/f1/e9f1605a9bbc1568361086d4c91bb8741697607336.pdf#page=8) | 8 | F0–F30 | 31 |
| [16080](https://static.maerklin.de/damcontent/f3/67/f3670b9473afe2cd6b9e53106be00b141775018101.pdf#page=6) | 6 | F0–F20 | 21 |
| [16081](https://static.maerklin.de/damcontent/6d/ee/6dee1b01ac93ad0b860ba8a03f2d3d6d1489766154.pdf#page=7) | 7 | F0–F16 | 17 |
| [16083](https://static.maerklin.de/damcontent/ad/85/ad853577669f382644654f9f78299aa51493375009.pdf#page=7) | 7 | F0–F16 | 17 |
| [16085](https://static.maerklin.de/damcontent/1e/6e/1e6ee5a17da18f8479f2aa71205e04da1764054064.pdf#page=8) | 8 | F0–F2, F4–F27 | 27 |
| [16089](https://static.maerklin.de/damcontent/d1/70/d170613c5ad5c2ffc4f9e99165b3a7ea1666269160.pdf#page=8) | 8 | F0–F20 | 21 |
| [16100](https://static.maerklin.de/damcontent/c6/c1/c6c14f29777d6efef34ea6bcc841233d1629438431.pdf#page=8) | 8 | F0–F28 | 29 |
| [16102](https://static.maerklin.de/damcontent/90/89/9089df64ee08cd651981e2b8ed8eadb21639639240.pdf#page=8) | 8 | F0–F28 | 29 |
| [16108](https://static.maerklin.de/damcontent/a2/a5/a2a5985cee1d0ef82370e7f3908f171c1568287284.pdf#page=7) | 7 | F0–F17 | 18 |
| [16109](https://static.maerklin.de/damcontent/8d/f5/8df5799dc1db7dbcf0952e42b9872eff1689247824.pdf#page=8) | 8 | F0–F29 | 30 |
| [16114](https://static.maerklin.de/damcontent/7e/34/7e34ddf86a76370e0340eb7ecac4e0371574256329.pdf#page=8) | 8 | F0–F20 | 21 |
| [16124](https://static.maerklin.de/damcontent/fa/8b/fa8be1d3b7e8acc8f194ba287f8770ec1710319309.pdf#page=8) | 8 | F0–F29 | 30 |
| [16125](https://static.maerklin.de/damcontent/be/57/be57ac8f90842516ac12e4b6737fbab81549026569.pdf#page=7) | 7 | F0–F19 | 20 |
| [16126](https://static.maerklin.de/damcontent/ab/00/ab0036cdcf6992f74987c725997a31721660729688.pdf#page=8) | 8 | F0–F29 | 30 |
| [16142](https://static.maerklin.de/damcontent/b9/7d/b97d72f90276b984c8daa985038ff35c1581917411.pdf#page=8) | 8 | F0–F28 | 29 |
| [16143](https://static.maerklin.de/damcontent/55/ca/55cae839f425dbf37639193b29fe1beb1612532219.pdf#page=8) | 8 | F0–F28 | 29 |
| [16144](https://static.maerklin.de/damcontent/6c/58/6c581f4e45b818b58c5ce523419ef1871603271512.pdf#page=8) | 8 | F0–F28 | 29 |
| [16155](https://static.maerklin.de/damcontent/17/12/171291111b92d35f238709b0cf9936921740573449.pdf#page=7) | 7 | F0–F18 | 19 |
| [16156](https://static.maerklin.de/damcontent/40/ad/40ad7a072835a2101dcd381aa84806eb1516952342.pdf#page=7) | 7 | F0–F18 | 19 |
| [16157](https://static.maerklin.de/damcontent/aa/cb/aacb263cd853e9cec0dca87c64a18e111739430771.pdf#page=6) | 6 | F0–F28 | 29 |
| [16166](https://static.maerklin.de/damcontent/9c/fd/9cfd3756d8f366abbd94539fbcca284f1710319290.pdf#page=6) | 6 | F0–F22 | 23 |
| [16181](https://static.maerklin.de/damcontent/9a/0f/9a0f735f1f5f0f2c9750365095fbd6101556169374.pdf#page=7) | 7 | F0–F18 | 19 |
| [16184](https://static.maerklin.de/damcontent/62/cd/62cdce0cc0fc4eee14e76eb11382d2c41654605845.pdf#page=8) | 8 | F0–F28 | 29 |
| [16189](https://static.maerklin.de/damcontent/80/06/80060fd85817ee9667cdcbfef2e55f721742550145.pdf#page=6) | 6 | F0–F28 | 29 |
| [16210](https://static.maerklin.de/damcontent/08/5e/085e70e501e886907cf7f4e7cb933d571568286404.pdf#page=7) | 7 | F0–F25 | 26 |
| [16223](https://static.maerklin.de/damcontent/10/53/10539017d06986b8703c7d4c5848b99b1493375109.pdf#page=7) | 7 | F0–F15 | 16 |
| [16225](https://static.maerklin.de/damcontent/ce/14/ce14d8ac03c5a87185d01a10cdd827d91657712075.pdf#page=8) | 8 | F0–F28 | 29 |
| [16226](https://static.maerklin.de/damcontent/68/6c/686c82c92828edf6d1c8dcdc01960fd91718088904.pdf#page=8) | 8 | F0–F28 | 29 |
| [16227](https://static.maerklin.de/damcontent/44/6a/446a93ff2ca3e692cb2947958cc88e251716386867.pdf#page=6) | 6 | F0–F28 | 29 |
| [16233](https://static.maerklin.de/damcontent/ba/9e/ba9e29acd1579446fec0c7c847accc4e1704981975.pdf#page=8) | 8 | F0–F15 | 16 |
| [16235](https://static.maerklin.de/damcontent/14/28/14281d6337ff30785cc208e2b1f2f0571762770915.pdf#page=6) | 6 | F0–F23 | 24 |
| [16240](https://static.maerklin.de/damcontent/1a/36/1a361cb21af52b2ee5a4dc7e5a6594a01721300625.pdf#page=6) | 6 | F0–F27 | 28 |
| [16248](https://static.maerklin.de/damcontent/4d/77/4d77fab4cbc6e74632670d673f5f7ba31721300610.pdf#page=6) | 6 | F0–F27 | 28 |
| [16249](https://static.maerklin.de/damcontent/a0/aa/a0aa71d2151753ef8e161c54858a24a81758792208.pdf#page=6) | 6 | F0–F27 | 28 |
| [16265](https://static.maerklin.de/damcontent/1f/62/1f62b4f7a4ef0985bcc843be20d608e61646131147.pdf#page=8) | 8 | F0–F28 | 29 |
| [16267](https://static.maerklin.de/damcontent/3a/3e/3a3e65248c207033afe154005e38df271676550962.pdf#page=8) | 8 | F0–F28 | 29 |
| [16268](https://static.maerklin.de/damcontent/68/19/68196ac055c341b47012b44be6efd6a11779254699.pdf#page=6) | 6 | F0–F29 | 30 |
| [16292](https://static.maerklin.de/damcontent/ca/40/ca406409509f4b73224f4bcbf7e454481464793010.pdf#page=7) | 7 | F0–F15 | 16 |
| [16293](https://static.maerklin.de/damcontent/9d/fa/9dfa78283c6edb23067f24d3e8f9a0501517407995.pdf#page=7) | 7 | F0–F4, F6, F8–F15 | 14 |
| [16297](https://static.maerklin.de/damcontent/2d/63/2d63593e53b5ee9b9729f48f8934c38d1601963783.pdf#page=8) | 8 | F0–F4, F6, F8–F15 | 14 |
| [16299](https://static.maerklin.de/damcontent/ff/19/ff191db78da0fb4121f24947baa13b411745818541.pdf#page=6) | 6 | F0–F26 | 27 |
| [16301](https://static.maerklin.de/damcontent/8b/55/8b55960ff6f5f968e60fd48eb12d669e1434535997.pdf#page=7) | 7 | F0–F10, F12–F15 | 15 |
| [16303](https://static.maerklin.de/damcontent/cf/7e/cf7e9bb5bfb2606bc91b235d4f18c37e1487786194.pdf#page=7) | 7 | F0–F15 | 16 |
| [16304](https://static.maerklin.de/damcontent/5e/d1/5ed1921180f148836e2deb3fb0151d111571119524.pdf#page=7) | 7 | F0–F28 | 29 |
| [16331](https://static.maerklin.de/damcontent/4f/3a/4f3a6c0c0465989741600c54544ec6f11676550985.pdf#page=8) | 8 | F0–F5 | 6 |
| [16342](https://static.maerklin.de/damcontent/b3/cd/b3cda499ca51fe5896b12d4a5758e4631464788655.pdf#page=7) | 7 | F0–F15 | 16 |
| [16343](https://static.maerklin.de/damcontent/70/c7/70c75d1cd6a7d5b39f0bd5b0ce55c9241434535796.pdf#page=7) | 7 | F0–F15 | 16 |
| [16344](https://static.maerklin.de/damcontent/6c/1a/6c1a34704e8f84e9b4de00f4467c862e1524485051.pdf#page=7) | 7 | F0–F26 | 27 |
| [16345](https://static.maerklin.de/damcontent/9e/0a/9e0a38740f44c1709939dddad531e58a1694695970.pdf#page=8) | 8 | F0–F31 | 32 |
| [16346](https://static.maerklin.de/damcontent/16/bb/16bb76c4a3eb6aec4fb6ef872b4d770c1710319258.pdf#page=8) | 8 | F0–F31 | 32 |
| [16351](https://static.maerklin.de/damcontent/e3/ba/e3bae33b4b4516f6d1dfb2f46f4bfa4a1608211945.pdf#page=7) | 7 | F0–F15 | 16 |
| [16386](https://static.maerklin.de/damcontent/b2/c6/b2c6c9410f7b944aea7a196e606f21ea1730272601.pdf#page=6) | 6 | F0–F28 | 29 |
| [16387](https://static.maerklin.de/damcontent/c3/f7/c3f73a4c9eb27469d21f37a8175cfb241730272616.pdf#page=6) | 6 | F0–F28 | 29 |
| [16388](https://static.maerklin.de/damcontent/ad/2e/ad2e6804e6cc21b5e64a145776c36ef31737370624.pdf#page=6) | 6 | F0–F28 | 29 |
| [16404](https://static.maerklin.de/damcontent/15/87/158792e6a7ceb257a240089b8b2725621624349958.pdf#page=8) | 8 | F0–F28 | 29 |
| [16407](https://static.maerklin.de/damcontent/23/1a/231a222395c405c31c33c58eaa1fb9391723711223.pdf#page=6) | 6 | F0–F29 | 30 |
| [16415](https://static.maerklin.de/damcontent/99/7c/997c25f98ef3cd5c3ebec0ebcb1673231582200605.pdf#page=7) | 7 | F0–F26 | 27 |
| [16431](https://static.maerklin.de/damcontent/42/d2/42d2d4d9104d7b1b253597f9fa21293e1680591787.pdf#page=8) | 8 | F0–F29 | 30 |
| [16433](https://static.maerklin.de/damcontent/0f/76/0f76fae0a57ff943e11fa016ffa27dfc1753334655.pdf#page=8) | 8 | F0–F28 | 29 |
| [16442](https://static.maerklin.de/damcontent/26/ca/26ca203b0c9c46510fed175f656efce51643611858.pdf#page=8) | 8 | F0–F28 | 29 |
| [16445](https://static.maerklin.de/damcontent/87/27/87279dc7666fcd5cf1f4d5193344c5071795437833.pdf#page=6) | 6 | F0–F28 | 29 |
| [16482](https://static.maerklin.de/damcontent/a0/b5/a0b5d9e826a9cbb009dbd824e5f3ae191517985698.pdf#page=7) | 7 | F0–F20 | 21 |
| [16521](https://static.maerklin.de/damcontent/b7/00/b700711d2f93cf2fbc1bcea4761279981728466853.pdf#page=6) | 6 | F0–F28 | 29 |
| [16612](https://static.maerklin.de/damcontent/2b/69/2b69d470989e63f111207304f8837a0e1770791450.pdf#page=6) | 6 | F0–F19 | 20 |
| [16630](https://static.maerklin.de/damcontent/0b/f0/0bf08e271473b2da4c86d87efb89b8fc1771824464.pdf#page=6) | 6 | F0–F28 | 29 |
| [16631](https://static.maerklin.de/damcontent/ce/97/ce97640d71d2bf9614e597956b69337b1775018072.pdf#page=6) | 6 | F0–F29 | 30 |
| [16642](https://static.maerklin.de/damcontent/0b/ec/0bec1287a492fc8b3194804b0b2568fd1557292272.pdf#page=7) | 7 | F0–F17 | 18 |
| [16651](https://static.maerklin.de/damcontent/0f/a3/0fa3358f180d4d89ebe0ace6fbbb161a1740573514.pdf#page=6) | 6 | F0–F27 | 28 |
| [16652](https://static.maerklin.de/damcontent/de/0d/de0d9c203796105e317e9c58e3c923461742550118.pdf#page=6) | 6 | F0–F27 | 28 |
| [16681](https://static.maerklin.de/damcontent/e1/e2/e1e23b05e2fc9e60b7376089c5ea728a1626947052.pdf#page=8) | 8 | F0–F25 | 26 |
| [16691](https://static.maerklin.de/damcontent/17/59/17598617e0be4c2613bc88da58cc350d1570607249.pdf#page=7) | 7 | F0–F19 | 20 |
| [16692](https://static.maerklin.de/damcontent/db/d0/dbd037143240ab3a405d5eca7ee3c0571565269175.pdf#page=7) | 7 | F0–F19 | 20 |
| [16693](https://static.maerklin.de/damcontent/ed/d2/edd239178eb193cfef2cca86cfb3b1411676550934.pdf#page=8) | 8 | F0–F21 | 22 |
| [16694](https://static.maerklin.de/damcontent/80/0c/800cf8645a4cd18846b90bbdea0b01331678696241.pdf#page=8) | 8 | F0–F21 | 22 |
| [16707](https://static.maerklin.de/damcontent/3b/7c/3b7c6898b268791774c753dd5b212d291709298328.pdf#page=6) | 6 | F0–F19 | 20 |
| [16721](https://static.maerklin.de/damcontent/b7/86/b78630fbdd44f0863e07719946bc6cfb1729244755.pdf#page=6) | 6 | F0–F28 | 29 |
| [16724](https://static.maerklin.de/damcontent/38/46/38465c91e0f39d73f79cf5985319d2641772698469.pdf#page=6) | 6 | F0–F2, F4–F28 | 28 |
| [16727](https://static.maerklin.de/damcontent/2b/94/2b943a6f8c895577b65d13548f7e7e851782811041.pdf#page=6) | 6 | F0–F2, F4–F28 | 28 |
| [16738](https://static.maerklin.de/damcontent/c8/62/c8629a836925c22594e43250e3c18e9b1553157848.pdf#page=7) | 7 | F0–F15 | 16 |
| [16763](https://static.maerklin.de/damcontent/d5/43/d543b75f448301158b66e7c5bd5f74e31754916793.pdf#page=7) | 7 | F0–F17 | 18 |
| [16764](https://static.maerklin.de/damcontent/74/09/74091e868624bcb23cf0e49feaee7b331754916659.pdf#page=8) | 8 | F0–F27 | 28 |
| [16791](https://static.maerklin.de/damcontent/1e/e8/1ee88b83313c16756cd5ca473bec15cb1791268334.pdf#page=6) | 6 | F0–F28 | 29 |
| [16821](https://static.maerklin.de/damcontent/ca/28/ca28db0192290ae6bd519cbbe5e3218b1571119551.pdf#page=7) | 7 | F0–F28 | 29 |
| [16822](https://static.maerklin.de/damcontent/00/89/0089880028a758ba381b5b2aa33822aa1637048192.pdf#page=8) | 8 | F0–F24 | 25 |
| [16824](https://static.maerklin.de/damcontent/cc/39/cc3969860d291d84780d10b3cbf550451663835230.pdf#page=8) | 8 | F0–F29 | 30 |
| [16825](https://static.maerklin.de/damcontent/bb/69/bb69df16573f489ed24b24e34c2070fe1637048236.pdf#page=8) | 8 | F0–F29 | 30 |
| [16826](https://static.maerklin.de/damcontent/8f/83/8f83c003b348d5dc05f9800eb0cbc4171743593422.pdf#page=6) | 6 | F0–F29 | 30 |
| [16827](https://static.maerklin.de/damcontent/c5/55/c555818346b610eed95e97fffb1b8e771729244777.pdf#page=6) | 6 | F0–F29 | 30 |
| [16828](https://static.maerklin.de/damcontent/98/5f/985f14039fc0c70f8b347d04710302fa1787551840.pdf#page=6) | 6 | F0–F29 | 30 |
| [16831](https://static.maerklin.de/damcontent/32/8f/328fda67eb8e9067a6a4d0d37635ae901712830204.pdf#page=6) | 6 | F0–F27 | 28 |
| [16832](https://static.maerklin.de/damcontent/3a/b5/3ab5af02cedec2fdc21e7c8f4978d0c51716386751.pdf#page=6) | 6 | F0–F27 | 28 |
| [16872](https://static.maerklin.de/damcontent/34/2e/342e30cf0a1e4d6a0e255fd7a047083a1464794374.pdf#page=7) | 7 | F0–F15 | 16 |
| [16873](https://static.maerklin.de/damcontent/60/2c/602cc198b844e37c159747e71dca7b971464797216.pdf#page=7) | 7 | F0–F15 | 16 |
| [16874](https://static.maerklin.de/damcontent/6e/55/6e55647b6c5a18fa9424eeb92663a9d41499341121.pdf#page=7) | 7 | F0–F28 | 29 |
| [16875](https://static.maerklin.de/damcontent/1a/61/1a61f9041530f13e28611f2d71ec1e7a1566485907.pdf#page=7) | 7 | F0–F28 | 29 |
| [16877](https://static.maerklin.de/damcontent/93/15/931522ea16d364a8a4c73fdd7278d89a1700118224.pdf#page=6) | 6 | F0–F25 | 26 |
| [16881](https://static.maerklin.de/damcontent/e8/36/e836fc1e6d8c0d1f0042b61937d6a74f1583238755.pdf#page=8) | 8 | F0–F19 | 20 |
| [16882](https://static.maerklin.de/damcontent/74/5e/745e43cdee8627795222a5a89065fef11583238797.pdf#page=8) | 8 | F0–F26 | 27 |
| [16883](https://static.maerklin.de/damcontent/b2/76/b276ddfaab3ca6252c193f1aea35718e1716387092.pdf#page=6) | 6 | F0–F24 | 25 |
| [16884](https://static.maerklin.de/damcontent/0a/71/0a714d2356511e9c5b951f4649f7783c1749037692.pdf#page=6) | 6 | F0–F24 | 25 |
| [16890](https://static.maerklin.de/damcontent/95/3f/953f7f0a52a0232da61b7b7f28b612e21746792571.pdf#page=6) | 6 | F0–F26 | 27 |
| [16903](https://static.maerklin.de/damcontent/da/26/da2668b9b597249630d27e3e870c90051470386624.pdf#page=7) | 7 | F0–F15 | 16 |
| [16906](https://static.maerklin.de/damcontent/19/1c/191c4d7b3f9b1040ce7052664bc05c5a1689247808.pdf#page=8) | 8 | F0–F25 | 26 |
| [16931](https://static.maerklin.de/damcontent/49/38/4938656b912943d3e700b41540472c1b1722327692.pdf#page=6) | 6 | F0–F29 | 30 |
| [16932](https://static.maerklin.de/damcontent/ba/5e/ba5ec97002dba59dbcaf9823fda43f811744869523.pdf#page=6) | 6 | F0–F29 | 30 |
| [16933](https://static.maerklin.de/damcontent/8b/d0/8bd0b80e825742e66d45704d1b4fa30a1788178403.pdf#page=6) | 6 | F0–F29 | 30 |
| [16952](https://static.maerklin.de/damcontent/bb/59/bb59621a7f1a7710c0f662c0c467f1341547102864.pdf#page=7) | 7 | F0–F9, F11–F15 | 15 |
| [16957](https://static.maerklin.de/damcontent/84/ad/84adb59fccf96e3a0022d24366dbcbb21503393729.pdf#page=7) | 7 | F0–F11, F14–F16 | 15 |
| [16959](https://static.maerklin.de/damcontent/cf/8c/cf8c0dc93024bc9833018e3c859eac111689247889.pdf#page=8) | 8 | F0–F28 | 29 |
| [16981](https://static.maerklin.de/damcontent/dd/e0/dde0d8edc76ed893def45281417214f61616395188.pdf#page=8) | 8 | F0–F28 | 29 |
| [16982](https://static.maerklin.de/damcontent/ea/5b/ea5b8191dfb4b8d8df69481c4b8df81f1669986160.pdf#page=8) | 8 | F0–F28 | 29 |
