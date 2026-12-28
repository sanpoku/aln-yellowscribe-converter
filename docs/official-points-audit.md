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
