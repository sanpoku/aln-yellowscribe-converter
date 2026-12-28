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

The live [Games Workshop Munitorum Field Manual index](https://40k-rules.warhammer-community.com/en) currently identifies version **v1.7** and lists **30 faction-specific points pages**. The pinned JSON snapshot in this repository captures only two of those pages: Titan Legions and Chaos Titan Legions. The remaining **28 faction pages are not yet represented by verified unit-cost entries** in this audit, even where their pages are present in the official index. A faction being listed on the index is not evidence that its unit costs have been captured.

The v1.7 page layout can contain several distinct pricing dimensions: fixed unit costs, model-count bands, first/second versus third-and-later unit ordinals, per-item wargear surcharges, and detachment/enhancement costs. These must not be flattened into one generic unit cost. In particular, detachment points, enhancement points, and wargear surcharges must not be treated as the base cost of a unit. The official December 2026 update notes that the Munitorum Field Manual was updated on 9 December 2026 ([Games Workshop update notice](https://www.warhammer-community.com/en-gb/articles/hinyh1uu/update-to-the-warhammer-40000-rules-site/)).

Before adding another faction snapshot, capture its exact official page URL, its displayed page version, retrieval date, catalogue ID if available, every unit's valid model-count and ordinal pricing bands, and any separately priced wargear. Missing or ambiguously extracted rows remain unverifiable; neither balance-update article summaries nor community catalogue XML may fill gaps in the official price table.
