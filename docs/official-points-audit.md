# Official points audit

## Purpose

ArmyBridge keeps ALN as the source of the roster being converted, but ALN values are not an independent authority for game points. The audit compares each ALN unit cost with a separately versioned reference published by Games Workshop. It never rewrites ALN values or silently adjusts a ROSZ export.

The first reference snapshot is deliberately narrow: the two Titan factions were checked against the current official 11th-edition Munitorum Field Manual on 2026-12-27. The Chaos Titan Legions page publishes four unit costs in v1.7. The Titan Legions page is also v1.7 but contains no unit-cost rows, so its reference is intentionally empty; values from its older v1.5 page are not carried forward. The snapshot is stored in `data/official-points/11e-2026-12-27.json`.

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

The live [Games Workshop Munitorum Field Manual index](https://40k-rules.warhammer-community.com/en) currently identifies version **v1.7** and lists **30 faction-specific points pages**. The pinned JSON snapshot in this repository now captures three of those pages: Adeptus Custodes (29 unit entries), Titan Legions (the current page has no unit-cost rows) and Chaos Titan Legions (four unit-cost entries). The remaining **27 faction pages are not yet represented by captured unit-cost entries** in this audit, even where their pages are present in the official index. A faction being listed on the index is not evidence that its unit costs have been captured.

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
