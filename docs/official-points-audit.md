# Official points audit

## Purpose

ArmyBridge keeps ALN as the source of the roster being converted, but ALN values are not an independent authority for game points. The audit compares each ALN unit cost with a separately versioned reference published by Games Workshop. It never rewrites ALN values or silently adjusts a ROSZ export.

The snapshot is stored in `data/official-points/11e-2026-12-27.json` and is versioned independently from the converter's community catalogue. It currently captures the live v1.7 Adeptus Custodes, Adepta Sororitas, Adeptus Mechanicus, Astra Militarum and Death Guard pages, plus the two Titan pages. The Chaos Titan Legions page publishes four unit costs; the current Titan Legions page has no unit-cost rows, so older v1.5 Imperial Titan values are not carried forward.

## Official source and provenance

- Publisher: Games Workshop.
- Rules update hub: [Warhammer 40,000 Rules, Updates and Points](https://40k-rules.warhammer-community.com/en), shown as version 1.7 when captured.
- Titan Legions points: [official Munitorum Field Manual faction page](https://mfm.warhammer-community.com/en/titan-legions), faction page version 1.7.
- Chaos Titan Legions points: [official Munitorum Field Manual faction page](https://mfm.warhammer-community.com/en/chaos-titan-legions), faction page version 1.7.
- The official December update article confirms that the Rules, Updates and Points site and Munitorum Field Manual were updated on 9 December 2026: [Warhammer 40,000 Balance Update](https://www.warhammer-community.com/en-gb/articles/hinyh1uu/update-to-the-warhammer-40000-rules-site/).

The overall rules hub version and the individual faction-page version are recorded separately. A future capture must update the snapshot date and source versions rather than overwriting provenance.

## Current verified values

| Official faction | Unit | Models | Official points |
|---|---|---:|---:|
| Chaos Titan Legions | Chaos Reaver Titan | 1 | 2,200 |
| Chaos Titan Legions | Chaos Warbringer Nemesis Titan | 1 | 2,600 |
| Chaos Titan Legions | Chaos Warhound Titan | 1 | 1,100 |
| Chaos Titan Legions | Chaos Warlord Titan | 1 | 3,500 |

The current Titan Legions v1.7 page contains no unit-cost rows. The four Imperial values formerly captured from v1.5 have been removed from the current snapshot and must now be reported as unverifiable. The Chaos page's four unit rows are current v1.7 values.


## Input validation and failure handling

ALN point values are accepted only as non-negative safe integers supplied as numbers or numeric strings. Surrounding whitespace on a non-empty numeric string is allowed; blank strings, booleans, arrays, objects, fractional values, negative values and unsafe integers are unverifiable rather than coerced. When a faction has no pinned reference, the audit still preserves a valid ALN integer for reporting but does not certify it. Duplicate official references for the same faction are rejected so a later entry cannot silently shadow the earlier source.


## Preview report alignment

The preview adapter does not treat an equal report count as proof of positional alignment. It also compares each report's normalized ALN unit name with the source unit at that position. Automatic multi-faction reports retain the zero-based original ALN source index, allowing repeated cards with the same displayed name to be checked as distinct source records. If the count, unit identity or preserved source index differs, positional faction routing is disabled for the complete audit batch; an independently supplied unit faction ID or exact uploaded root-catalogue ID may still provide a reference. An uploaded root-catalogue ID is accepted only when exactly one official snapshot carries it; duplicate IDs are treated as ambiguous. The preview adapter also disables the audit engine's generic single-reference inference, so a one-item official reference list cannot certify an uploaded catalogue unless the exact catalogue ID matches or the unit report carries an explicit faction ID. This check is advisory and does not change resolver readiness, download eligibility, ALN points or ROSZ serialization.

Regression coverage includes same-length reports reordered across different unit names and repeated unit names whose preserved source indexes are swapped.


## Coverage of the live official index

The live [Games Workshop Munitorum Field Manual index](https://40k-rules.warhammer-community.com/en) currently identifies version **v1.7** and lists **30 faction-specific points pages**. The pinned JSON snapshot in this repository now captures seven of those pages: Adeptus Custodes (29 unit entries), Adepta Sororitas (33 unit entries), Adeptus Mechanicus (34 unit entries), Astra Militarum (72 unit entries, including 27 separately priced wargear rules), Death Guard (36 unit entries), Titan Legions (the current page has no unit-cost rows) and Chaos Titan Legions (four unit-cost entries). The remaining **23 faction pages are not yet represented by captured unit-cost entries** in this audit, even where their pages are present in the official index. A faction being listed on the index is not evidence that its unit costs have been captured.

The v1.7 page layout can contain several distinct pricing dimensions: fixed unit costs, model-count bands, first/second versus third-and-later unit ordinals, per-item wargear surcharges, and detachment/enhancement costs. These must not be flattened into one generic unit cost. In particular, detachment points, enhancement points, and wargear surcharges must not be treated as the base cost of a unit. The official December 2026 update notes that the Munitorum Field Manual was updated on 9 December 2026 ([Games Workshop update notice](https://www.warhammer-community.com/en-gb/articles/hinyh1uu/update-to-the-warhammer-40000-rules-site/)).

Before adding another faction snapshot, capture its exact official page URL, its displayed page version, retrieval date, catalogue ID if available, every unit's valid model-count and ordinal pricing bands, and any separately priced wargear. Missing or ambiguously extracted rows remain unverifiable; neither balance-update article summaries nor community catalogue XML may fill gaps in the official price table.


## Added Adeptus Custodes reference — captured 2026-12-28

The official [Adeptus Custodes MFM page](https://40k-rules.warhammer-community.com/en/adeptus-custodes) was inspected in a live browser, including the complete unit-cost section. It displays **v1.7** and contains **29 unit entries**: 24 main Adeptus Custodes entries and five Anathema Psykana entries. The current snapshot records every visible unit cost and model-count band. The green ▲/▼ values are historical change indicators, not additional points, and are not applied to the final published cost.

Ordinal shorthand in the table is relative to repeated instances of the same official unit entry in the ALN roster: *1–2 → 3+* means the first and second units use the first value, and the third and later units use the second. *1 → 2+* means the first unit has a separate value from later duplicates.

| Official unit | Model count and current v1.7 costs | Separately priced wargear |
|---|---|---|
| Allarus Custodians | 2 models: 180 → 210; 3 models: 270 → 300 (1–2 → 3+) | None published |
| Aquilon Terminators with Solarite Power Gauntlets | 3 models: 270 → 300 (1–2 → 3+) | None published |
| Aquilon Terminators with Solarite Power Talons | 3 models: 260 → 290 (1–2 → 3+) | None published |
| Ares Gunship | 1 model: 580 → 610 (1 → 2+) | None published |
| Blade Champion | 1 model: 165 → 185 (1–2 → 3+) | None published |
| Caladius Annihilator Grav-Tank | 1 model: 250 → 280 (1–2 → 3+) | None published |
| Caladius Grav-Tank | 1 model: 230 → 260 (1–2 → 3+) | None published |
| Contemptor-Achillus Dreadnought | 1 model: 230 → 260 (1–2 → 3+) | None published |
| Contemptor-Galatus Dreadnought | 1 model: 230 → 260 (1–2 → 3+) | None published |
| Coronus Grav-Carrier | 1 model: 210 → 230 (1–2 → 3+) | None published |
| Custodian Guard Sodality | 3 models: 230 (1–3) → 260 (4+) | None published |
| Custodian Wardens | 2 models: 190 → 220; 3 models: 285 → 315 (1–2 → 3+) | None published |
| Gyrfalcon Jetbike Sodality | 2 models: 250 → 280 (1–2 → 3+) | None published |
| Orion Assault Dropship | 1 model: 690 → 740 (1 → 2+) | None published |
| Pallas Grav-Attack | 1 model: 125 → 135 (1–2 → 3+) | None published |
| Sentinel Guard Sodality | 3 models: 230 (1–3) → 260 (4+) | None published |
| Shield-Captain | 1 model: 180 → 200 (1 → 2+) | Praesidium Shield: +35 per shield |
| Shield-Captain in Allarus Terminator Armour | 1 model: 175 → 195 (1 → 2+) | None published |
| Shield-Captain on Dawneagle Jetbike | 1 model: 205 → 225 (1 → 2+) | None published |
| Telemon Heavy Dreadnought | 1 model: 290 → 320 (1–2 → 3+) | None published |
| Trajann Valoris | 1 model: 280 (single band) | None published |
| Venatari with Kinetic Destroyers | 3 models: 230 → 255 (1–2 → 3+) | None published |
| Venatari with Verutum Lances | 3 models: 270 → 300 (1–2 → 3+) | None published |
| Vertus Praetors | 2 models: 220 → 240; 3 models: 330 → 350 (1–2 → 3+) | None published |
| Anathema Psykana Rhino | 1 model: 70 (1–3) → 80 (4+) | None published |
| Knight-Centura | 1 model: 55 (single band) | None published |
| Prosecutor Squad | 4 models: 45; 5: 50; 9: 80; 10: 90 | None published |
| Vigilator Squad | 4 models: 50; 5: 55; 9: 90; 10: 100 | None published |
| Witchseeker Squad | 4 models: 55; 5: 60; 9: 100; 10: 110 | None published |

### Source identity and safety boundaries

The official MFM page does not display a numeric catalogue/root ID. For automatic preview routing, the snapshot cross-references the page to the exact Adeptus Custodes root ID 1f19-6509-d906-ca10 from the pinned community BattleScribe catalogue Imperium - Adeptus Custodes.cat, release bsdata-v1.6.2, source commit 3020ada1eab676da822502293880cc0828835bc8. This is a separate catalogue-identity source, explicitly recorded as such in the JSON; it is not represented as an ID published by Games Workshop.

The Shield-Captain's +35-point Praesidium Shield surcharge is captured as a separate pricing record. The audit engine adds it only when every equipment item in that unit's submitted list matches exactly one official priced-wargear name or alias and has a positive integer quantity. An exact one-shield selection therefore adds 35 points to the 180- or 200-point base band; multiple quantities are multiplied by the published per-shield rate. If the record includes any additional equipment item that cannot be classified safely, the result stays **unverifiable_wargear** rather than silently omitting or guessing its cost. The other 28 unit entries have no separately priced wargear line on this MFM page and are recorded with their published unit costs.

French unit-name aliases are limited to the exact names evidenced in the archived Custodes ALN source list: Allarus Custodians, Caladius Annihilator, Contemptor-Galatus Dreadnought, Prosecutor Squad, Witchseeker Squad, Venatari with Verutum Lances and Telemon Heavy Dreadnought. Other official entries remain available for exact English-name matches; this snapshot does not claim complete French ALN alias coverage.


When a verified or mismatched unit includes an explicitly recognized priced wargear item, the audit result exposes both base unit points and the separate surcharge. The catalogue preview displays this as a breakdown, for example base unit cost plus the official Praesidium Shield surcharge. This breakdown is rendered as ordinary text and does not change the unit's resolution status or the ROSZ export cost.


## Added Death Guard reference, captured 2026-12-28

The official [Death Guard MFM page](https://40k-rules.warhammer-community.com/en/death-guard) displays **v1.7** and contains **36 unit entries**. All 36 entries were readable in the live page extraction. The table includes Nurgle daemon units shown on the Death Guard faction page; they are retained under the Death Guard page identity instead of being silently reclassified as a different MFM page. Detachment and enhancement prices are excluded, and historical ▲/▼ change markers are not applied.

| Official unit | Current v1.7 points |
|---|---|
| Biologus Putrifier | 1 model: 60 |
| Blightlord Terminators | 3 / 5 / 10 models: 115 / 185 / 390 (1st–2nd units); 145 / 215 / 420 (3rd+) |
| Chaos Land Raider | 1 model: 220 (1st–2nd); 240 (3rd+) |
| Chaos Predator Annihilator | 1 model: 130 (1st–2nd); 140 (3rd+) |
| Chaos Predator Destructor | 1 model: 140 (1st–2nd); 150 (3rd+) |
| Chaos Rhino | 1 model: 85 (1st–3rd); 95 (4th+) |
| Chaos Spawn | 2 models: 80 |
| Daemon Prince of Nurgle | 1 model: 170 |
| Daemon Prince of Nurgle with Wings | 1 model: 160 |
| Deathshroud Terminators | 3 / 6 models: 150 / 305 (1st–2nd); 160 / 315 (3rd+) |
| Defiler | 1 model: 300 (1st); 350 (2nd+) |
| Foetid Bloat-Drone | 1 model: 100 (1st–2nd); 110 (3rd+) |
| Foetid Bloat-Drone with Heavy Blight Launcher | 1 model: 125 (1st–2nd); 135 (3rd+) |
| Foul Blightspawn | 1 model: 60 |
| Helbrute | 1 model: 105 |
| Icon Bearer | 1 model: 45 |
| Lord of Contagion | 1 model: 110 |
| Lord of Poxes | 1 model: 65 |
| Lord of Virulence | 1 model: 90 |
| Malignant Plaguecaster | 1 model: 75 (1st–2nd); 85 (3rd+) |
| Miasmic Malignifier | 1 model: 105 |
| Mortarion | 1 model: 390 |
| Myphitic Blight-haulers | 1 / 2 models: 105 / 190 (1st–2nd); 115 / 200 (3rd+) |
| Noxious Blightbringer | 1 model: 50 |
| Plagueburst Crawler | 1 model: 170 (1st–2nd); 200 (3rd+) |
| Plague Marines | 5 / 7 / 10 models: 100 / 125 / 190 |
| Plague Surgeon | 1 model: 50 |
| Poxwalkers | 10 / 20 models: 65 / 140 |
| Tallyman | 1 model: 60 |
| Typhus | 1 model: 105 |
| Beasts of Nurgle | 1 / 2 models: 70 / 140 |
| Great Unclean One | 1 model: 255 (1st–2nd); 270 (3rd+) |
| Nurglings | 3 / 6 models: 40 / 90 |
| Plaguebearers | 10 models: 105 |
| Plague Drones | 3 / 6 models: 100 / 200 |
| Rotigus | 1 model: 270 |

### Defiler, separately priced wargear

The Death Guard v1.7 page lists two explicit per-item surcharges for the Defiler:

- Heavy Reaper Autocannon: **+15 points per item**.
- Hades Lascannon: **+10 points per item**.

These are captured as separate wargearCosts records, not folded into the Defiler base cost. The audit engine adds a surcharge only when every submitted equipment item matches exactly one published priced-wargear name or alias and has a positive integer quantity. An additional unrecognized equipment item leaves the result **unverifiable_wargear**. No French surcharge alias is inferred from a similar-sounding but different weapon label.

### Source identity and limitations

The official MFM page does not display a numeric catalogue/root ID. The JSON cross-references the page to the exact Death Guard root ID 5108-f98-63c2-53cb from the pinned community BattleScribe catalogue Chaos - Death Guard.cat, release bsdata-v1.6.2, source commit 3020ada1eab676da822502293880cc0828835bc8. This is a separate catalogue-identity source, not a numeric ID published by Games Workshop.

French ALN aliases are recorded only where the repository's existing Death Guard source mapping supports them, including Intendant → Tallyman, Profanateur → Defiler, Marines de la Peste → Plague Marines, and the evidenced character and squad names. The page's surcharge labels remain in English until a direct French-to-official priced-wargear mapping is verified.


## Added Adepta Sororitas reference, captured 2026-12-28

The official [Adepta Sororitas MFM page](https://40k-rules.warhammer-community.com/en/adepta-sororitas) displays **v1.7** and contains **33 unit entries**. The full Faction Points section was inspected in a live browser. Detachment points and enhancement costs are excluded. Historical ▲/▼ markers are retained separately as page metadata and are never added to or subtracted from the displayed unit costs.

| Official unit | Current v1.7 points | Separately priced wargear |
|---|---|---|
| Aestred Thurga and Agathae Dolan | 2 models: 80 | None published |
| Arco-Flagellants | 3 / 10 models: 50 / 140 | None published |
| Battle Sisters Squad | 10 models: 100 | None published |
| Canoness | 1 model: 60 | None published |
| Canoness with Jump Pack | 1 model: 75 | None published |
| Castigator | 1 model: 175 (1st–2nd); 195 (3rd+) | None published |
| Celestian Insidiants | 10 models: 115 (1st–2nd); 125 (3rd+) | None published |
| Celestian Sacresants | 5 / 10 models: 75 / 150 (1st–2nd); 85 / 160 (3rd+) | None published |
| Daemonifuge | 2 models: 85 | None published |
| Dialogus | 1 model: 30 | None published |
| Dogmata | 1 model: 35 | None published |
| Dominion Squad | 10 models: 100 (1st–2nd); 110 (3rd+) | Meltagun: +5 per item |
| Exorcist | 1 model: 180 (1st–2nd); 220 (3rd+) | None published |
| Hospitaller | 1 model: 65 (1st); 75 (2nd+) | None published |
| Imagifier | 1 model: 45 | None published |
| Immolator | 1 model: 110 (1st–3rd); 125 (4th+) | Twin Multi-melta: +15 per item |
| Intranzia Fraye | 1 model: 155 | None published |
| Junith Eruita | 1 model: 105 | None published |
| Ministorum Priest | 1 model: 50 | None published |
| Mortifiers | 1 / 2 models: 70 / 140 | None published |
| Morvenn Vahl | 1 model: 245 | None published |
| Palatine | 1 model: 50 | None published |
| Paragon Warsuits | 3 models: 185 (1st–2nd); 195 (3rd+) | Multi-melta: +5 per item |
| Penitent Engines | 1 / 2 models: 70 / 140 | None published |
| Repentia Squad | 5 / 10 models: 70 / 150 (1st–2nd); 80 / 160 (3rd+) | None published |
| Retributor Squad | 5 models: 105 (1st–2nd); 115 (3rd+) | Multi-melta: +5 per item |
| Saint Celestine | 3 models: 125 | None published |
| Sanctifiers | 9 models: 110 | None published |
| Seraphim Squad | 5 / 10 models: 75 / 150 (1st–2nd); 85 / 160 (3rd+) | None published |
| Sisters Novitiate Squad | 10 models: 90 | None published |
| Sororitas Rhino | 1 model: 75 (1st–3rd); 85 (4th+) | None published |
| Triumph of Saint Katherine | 1 model: 260 | None published |
| Zephyrim Squad | 5 / 10 models: 75 / 150 (1st–2nd); 85 / 160 (3rd+) | None published |

### Source identity and audit limits

The official page shows unit costs but does not publish a BattleScribe catalogue ID. For preview routing, the JSON snapshot cross-references the page to the exact pinned community root `b39e-4401-8f3e-fdf7`, from `Imperium - Adepta Sororitas.cat`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. This is a separate catalogue-identity source, explicitly recorded as such in the JSON; the ID is not attributed to Games Workshop.

The four published surcharges are represented independently from the base cost. The audit engine adds a surcharge only when each equipment item in the submitted unit matches an exact official priced-wargear name or a source-backed alias with a positive integer quantity. An unclassified extra equipment item leaves the result **unverifiable_wargear**. For this snapshot, the French `Multi-fuseur` alias is retained only for the two Multi-melta entries where the faction-scoped ALN alias table establishes the exact equivalence. No French alias is invented for Meltagun or Twin Multi-melta.

The official page's ▲ entries are Castigator, Celestian Insidiants, Dominion Squad, Exorcist, Immolator, Intranzia Fraye, Mortifiers, Morvenn Vahl, Paragon Warsuits, Repentia Squad, Sororitas Rhino and Triumph of Saint Katherine. ▼ entries are Dialogus, Dogmata, Imagifier and Saint Celestine; Paragon Warsuits carries both markers. These markers are not point modifiers. The snapshot contains only unit costs and the four separately priced equipment options, not detachment or enhancement points.

French ALN unit aliases in this points reference are limited to the exact names already evidenced by the existing Sororitas source roster and its faction-scoped alias mapping. This is not a declaration that all French unit names or equipment are covered. The separate ALN resolver report still has 10 of 16 source selections fully ready; the six composition/equipment blockers remain unchanged.

## Added Adeptus Mechanicus reference, captured 2026-12-28

The official [Adeptus Mechanicus MFM page](https://40k-rules.warhammer-community.com/en/adeptus-mechanicus) displays **v1.7**. The live browser extraction returned 34 unique named entries in its structured Faction Points data; its accompanying prose reported 33 rows, so the structured list cardinality was checked independently against the 34 non-Legends datasheets shown in a separate current faction inventory. The snapshot records the 34 unique non-Legends MFM entries below. Detachments and enhancements are excluded. Historical unit-name, cost and wargear markers are retained separately and are never applied as additional price adjustments.

| Official unit | Current v1.7 points | Separately priced wargear |
|---|---|---|
| Archaeopter Fusilave | 1 model: 160 | None published |
| Archaeopter Stratoraptor | 1 model: 185 | None published |
| Archaeopter Transvector | 1 model: 145 | None published |
| Belisarius Cawl | 1 model: 245 | None published |
| Corpuscarii Electro-Priests | 5 / 10 models: 50 / 100 | None published |
| Cybernetica Datasmith | 1 model: 20 | None published |
| Fulgurite Electro-Priests | 5 / 10 models: 55 / 110 | None published |
| Hastarii Exterminators | 5 models: 90 (1st–2nd); 105 (3rd+) | None published |
| Hastarii Fusiliers | 5 models: 105 (1st–2nd); 120 (3rd+) | None published |
| Ironstrider Ballistarii | 1 / 2 / 3 models: 85 / 170 / 265 (1st–2nd); 100 / 185 / 280 (3rd+) | Twin Cognis Lascannon: +5 per item |
| Kastelan Robots | 2 / 4 models: 150 / 320 (1st–2nd); 180 / 350 (3rd+) | None published |
| Kataphron Breachers | 3 / 6 models: 130 / 260 | None published |
| Kataphron Destroyers | 3 / 6 models: 100 / 200 | None published |
| Onager Dunecrawler | 1 model: 160 | None published |
| Pteraxii Skystalkers | 5 / 10 models: 75 / 150 (1st–2nd); 85 / 160 (3rd+) | None published |
| Pteraxii Sterylizors | 5 / 10 models: 75 / 150 (1st–2nd); 85 / 160 (3rd+) | None published |
| Serberys Raiders | 3 / 6 models: 60 / 105 | None published |
| Serberys Sulphurhounds | 3 / 6 models: 55 / 95 | None published |
| Servitor Battleclade | 9 models: 75 (1st–2nd); 85 (3rd+) | None published |
| Sicarian Infiltrators | 5 / 10 models: 75 / 155 (1st–2nd); 85 / 165 (3rd+) | None published |
| Sicarian Ruststalkers | 5 / 10 models: 75 / 160 (1st–2nd); 85 / 170 (3rd+) | None published |
| Skitarii Marshal | 1 model: 30 | None published |
| Skitarii Rangers | 10 models: 85 | None published |
| Skitarii Vanguard | 10 models: 80 | None published |
| Skorpius Disintegrator | 1 model: 170 | Ferrumite cannon: +10 per item |
| Skorpius Dunerider | 1 model: 75 (1st–3rd); 85 (4th+) | None published |
| Sydonian Dragoons with Radium Jezzails | 1 / 2 / 3 models: 50 / 90 / 130 | None published |
| Sydonian Dragoons with Taser Lances | 1 / 2 / 3 models: 60 / 120 / 170 | None published |
| Sydonian Skatros | 1 model: 45 | None published |
| Technoarcheologist | 1 model: 45 | None published |
| Tech-Priest Dominus | 1 model: 60 | None published |
| Tech-Priest Enginseer | 1 model: 65 | None published |
| Tech-Priest Manipulus | 1 model: 60 | None published |
| Thulia Ghuld | 1 model: 205 | None published |

### Source identity and audit limits

The official MFM page does not publish a BattleScribe catalogue ID. For preview routing, the JSON snapshot cross-references the exact pinned community root `77b9-2f66-3f9b-5cf3`, from `Imperium - Adeptus Mechanicus`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. The ID is a separate catalogue-identity cross-reference, not an identifier attributed to Games Workshop.

The only separately priced wargear entries on this faction page are Twin Cognis Lascannon (+5 per item) for Ironstrider Ballistarii and Ferrumite cannon (+10 per item) for Skorpius Disintegrator. The French ALN source mapping supports `Canon Ferrumite` as an alias of Ferrumite cannon; no French alias is assigned to Twin Cognis Lascannon. The audit engine requires every selected equipment item to match a published priced-wargear name or a supported alias, with a positive integer quantity. An unclassified extra equipment item remains **unverifiable_wargear**.

The live page displays historical arrows and deltas for Belisarius Cawl, Electro-Priests, Hastarii Exterminators, Ironstrider Ballistarii, Kastelan Robots, Kataphron Breachers, Onager Dunecrawler, Skitarii Marshal, Skitarii Vanguard, Skorpius Disintegrator, Sydonian Dragoons, Tech-Priest Enginseer and Thulia Ghuld. The exact marker strings are retained in each entry's `changeMarkers` field for provenance; the current published values above, rather than marker deltas, drive the audit.

French unit aliases are limited to names established by the existing Adeptus Mechanicus ALN source-mapping report, including Cybernetica Datasmith, Ironstrider Ballistarii, Kastelan Robots, Kataphron Breachers and Destroyers, Onager Dunecrawler, Sicarian Infiltrators, Skitarii Rangers and Vanguard, Skorpius Disintegrator, Technoarcheologist and Tech-Priest Manipulus. Unmapped rows remain available for exact official English-name matches; this snapshot does not claim exhaustive French alias coverage.

The separate resolver sample is still 14/15 ready: the complete 2,000-point, 15-card source roster remains blocked by Kataphron Destroyers' mutually exclusive Wargear 2 choices. The MFM points snapshot does not change resolver readiness or imply that the full ALN roster exports.

## Added Astra Militarum reference, captured 2026-12-28

The official [Astra Militarum MFM page](https://40k-rules.warhammer-community.com/en/astra-militarum) displays **v1.7**. The live browser extraction confirmed that all **72 unit rows** are visible in the Faction Points section after page load. Detachments and enhancements are excluded. The source lists model-size prices and, where applicable, separate ordinal bands for the first, second, third-plus or later duplicate units. When a unit has ordinal costs, the JSON stores those as `unitCountCosts` and omits the duplicate model-cost rows from `costs`, so the same price is never counted twice. Historical ▲/▼ markers are retained separately and are never applied as additional point changes.

| Official unit | Current v1.7 points | Separately priced wargear |
|---|---|---|
| Aegis Defence Line | 1 model(s): 145 | None published |
| Armoured Sentinels | 1 model(s): 65; 2 model(s): 120 | None published |
| Artillery Team | 1 model(s): 95 | None published |
| Attilan Rough Riders | 1st–2nd: 5 models: 60 / 10 models: 120; 3rd+: 5 models: 65 / 10 models: 125 | None published |
| Avenger Strike Fighter | 1 model(s): 130 | None published |
| Baneblade | 1st: 1 models: 415; 2rd+: 1 models: 450 | None published |
| Banehammer | 1st: 1 models: 385; 2rd+: 1 models: 420 | None published |
| Banesword | 1st: 1 models: 415; 2rd+: 1 models: 450 | None published |
| Basilisk | 1st–2nd: 1 models: 115; 3rd+: 1 models: 145 | None published |
| Bullgryn Squad | 1st–2nd: 3 models: 90 / 6 models: 200; 3rd+: 3 models: 120 / 6 models: 230 | None published |
| Cadian Castellan | 1 model(s): 55 | None published |
| Cadian Command Squad | 5 model(s): 60 | None published |
| Cadian Heavy Weapons Squad | 3 model(s): 65 | None published |
| Cadian Recon Squad | 10 model(s): 80 | None published |
| Cadian Shock Troops | 10 model(s): 65; 20 model(s): 130 | None published |
| Catachan Command Squad | 5 model(s): 60 | None published |
| Catachan Heavy Weapons Squad | 3 model(s): 70 | None published |
| Catachan Jungle Fighters | 10 model(s): 65; 20 model(s): 120 | None published |
| Centaur RSV | 1st–3rd: 1 models: 65; 4rd+: 1 models: 75 | None published |
| Chimera | 1st–3rd: 1 models: 75; 4rd+: 1 models: 85 | None published |
| Commissar | 1 model(s): 30 | None published |
| Commissar Graves | 1 model(s): 125 | None published |
| Commissar Graves on Foot | 1 model(s): 65 | None published |
| Commissar Yarrick | 1 model(s): 130 | None published |
| Cyclops Demolition Vehicle | 1st–2nd: 1 models: 40; 3rd+: 1 models: 45 | None published |
| Death Korps of Krieg | 10 model(s): 65; 20 model(s): 130 | None published |
| Death Riders | 5 model(s): 60; 10 model(s): 110 | None published |
| Deathstrike | 1st–2nd: 1 models: 125; 3rd+: 1 models: 145 | None published |
| Doomhammer | 1st: 1 models: 380; 2rd+: 1 models: 410 | None published |
| Field Ordnance Battery | 2 model(s): 90 | Bombast Field Gun: +10/item |
| Gaunt's Ghosts | 6 model(s): 95 | None published |
| Hellhammer | 1st: 1 models: 385; 2rd+: 1 models: 415 | None published |
| Hellhound | 1st–2nd: 1 models: 105; 3rd+: 1 models: 115 | None published |
| Hippogriff AFV | 1 model(s): 70; 2 model(s): 130 | None published |
| Hydra | 1 model(s): 90 | None published |
| Kasrkin | 1st–2nd: 10 models: 105; 3rd+: 10 models: 120 | None published |
| Krieg Combat Engineers | 1st–2nd: 5 models: 65 / 10 models: 95; 3rd+: 5 models: 75 / 10 models: 105 | None published |
| Krieg Command Squad | 6 model(s): 60 | None published |
| Krieg Heavy Weapons Squad | 4 model(s): 70 | Krieg Heavy Flamer: +5/item |
| Leman Russ Battle Tank | 1st–2nd: 1 models: 160; 3rd+: 1 models: 175 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Commander | 1st–2nd: 1 models: 180; 3rd+: 1 models: 195 | Demolisher Battle Cannon: +15/item; Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Demolisher | 1st–2nd: 1 models: 160; 3rd+: 1 models: 175 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Eradicator | 1st–2nd: 1 models: 145; 3rd+: 1 models: 160 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Executioner | 1st–2nd: 1 models: 145; 3rd+: 1 models: 160 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Exterminator | 1st–2nd: 1 models: 160; 3rd+: 1 models: 175 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Punisher | 1st–2nd: 1 models: 130; 3rd+: 1 models: 145 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Leman Russ Vanquisher | 1st–2nd: 1 models: 130; 3rd+: 1 models: 145 | Multi-melta: +5/item; Lascannon: +5/item; Plasma cannon: +5/item |
| Lord Marshal Dreir | 1 model(s): 70 | None published |
| Lord Solar Leontus | 1 model(s): 120 | None published |
| Manticore | 1st–2nd: 1 models: 150; 3rd+: 1 models: 180 | None published |
| Militarum Tempestus Command Squad | 1st–2nd: 5 models: 90; 3rd+: 5 models: 110 | None published |
| Ministorum Priest | 1 model(s): 35 | None published |
| Nork Deddog | 1 model(s): 60 | None published |
| Ogryn Bodyguard | 1 model(s): 40 | None published |
| Ogryn Squad | 3 model(s): 60; 6 model(s): 120 | None published |
| Primaris Psyker | 1 model(s): 60 | None published |
| Ratlings | 5 model(s): 60; 10 model(s): 100 | None published |
| Rogal Dorn Battle Tank | 1st: 1 models: 245; 2rd+: 1 models: 260 | None published |
| Rogal Dorn Commander | 1st: 1 models: 275; 2rd+: 1 models: 290 | None published |
| Scout Sentinels | 1 model(s): 55; 2 model(s): 100 | None published |
| Shadowsword | 1st: 1 models: 375; 2rd+: 1 models: 405 | None published |
| Sly Marbo | 1 model(s): 55 | None published |
| Stormlord | 1st: 1 models: 395; 2rd+: 1 models: 430 | None published |
| Stormsword | 1st: 1 models: 430; 2rd+: 1 models: 465 | None published |
| Taurox | 1st–3rd: 1 models: 65; 4rd+: 1 models: 75 | None published |
| Taurox Prime | 1st–3rd: 1 models: 75; 4rd+: 1 models: 85 | None published |
| Tech-Priest Enginseer | 1 model(s): 45 | None published |
| Tempestus Aquilons | 10 model(s): 95 | None published |
| Tempestus Scions | 5 model(s): 70; 10 model(s): 150 | None published |
| Ursula Creed | 1 model(s): 70 | None published |
| Valkyrie | 1st–2nd: 1 models: 170; 3rd+: 1 models: 180 | None published |
| Wyvern | 1st–2nd: 1 models: 95; 3rd+: 1 models: 125 | None published |

### Source identity and audit limits

The official page does not publish a BattleScribe catalogue ID. For preview routing, the JSON snapshot cross-references the exact pinned community root `b0ae-12a5-c84-ea45`, from `Imperium - Astra Militarum.cat`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`, revision `10602`. This is a separate catalogue-identity cross-reference, not an identifier attributed to Games Workshop.

The 27 separately priced wargear rules appear across ten unit entries: Field Ordnance Battery; Krieg Heavy Weapons Squad; and the eight Leman Russ variants/commander entries. The reference keeps each published rule attached only to its owning unit and applies it only when every submitted equipment item matches one exact priced option or a supported alias with a positive integer quantity. Source-backed French aliases are present only for the already established faction mappings: `Multi-fuseur` for Multi-melta and `Canon laser` for Lascannon, alongside the exact ALN unit aliases in the candidate report. No French names are invented for Bombast Field Gun, Krieg Heavy Flamer, Demolisher Battle Cannon or Plasma cannon. Unknown additional gear remains **unverifiable_wargear**.

The source page shows historical markers on Cadian Shock Troops, Catachan Jungle Fighters, Commissar Yarrick, Death Korps of Krieg, Hellhound, Hippogriff AFV, Leman Russ Commander, Militarum Tempestus Command Squad, Rogal Dorn Battle Tank, Rogal Dorn Commander, Tempestus Scions and Ursula Creed. Exact marker text is retained in `changeMarkers`; the current published values above, rather than marker deltas, drive the audit.

French unit aliases are limited to the exact ALN labels already recorded in the source-backed Astra Militarum roster mapping. The independent resolver sample still has **11/17 selections ready** and six blocked by source/profile or catalogue constraints. Capturing official point values does not change resolver readiness or imply that the complete list exports.