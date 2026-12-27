# Official points audit

## Purpose

ArmyBridge keeps ALN as the source of the roster being converted, but ALN values are not an independent authority for game points. The audit compares each ALN unit cost with a separately versioned reference published by Games Workshop. It never rewrites ALN values or silently adjusts a ROSZ export.

The first reference snapshot is deliberately narrow: Titan Legions and Chaos Titan Legions, captured from the official 11th-edition Munitorum Field Manual on 2026-12-27. The snapshot is stored in `data/official-points/11e-2026-12-27.json`.

## Official source and provenance

- Publisher: Games Workshop.
- Rules update hub: [Warhammer 40,000 Rules, Updates and Points](https://40k-rules.warhammer-community.com/en), shown as version 1.7 when captured.
- Titan Legions points: [official Munitorum Field Manual faction page](https://mfm.warhammer-community.com/en/titan-legions), faction page version 1.5.
- Chaos Titan Legions points: [official Munitorum Field Manual faction page](https://mfm.warhammer-community.com/en/chaos-titan-legions), faction page version 1.5.
- The official December update article confirms that the Rules, Updates and Points site and Munitorum Field Manual were updated on 9 December 2026: [Warhammer 40,000 Balance Update](https://www.warhammer-community.com/en-gb/articles/hinyh1uu/update-to-the-warhammer-40000-rules-site/).

The overall rules hub version and the individual faction-page version are recorded separately. A future capture must update the snapshot date and source versions rather than overwriting provenance.

## Initial verified values

| Official faction | Unit | Models | Official points |
|---|---|---:|---:|
| Titan Legions | Reaver Titan | 1 | 2,200 |
| Titan Legions | Warbringer Nemesis Titan | 1 | 2,600 |
| Titan Legions | Warhound Titan | 1 | 1,100 |
| Titan Legions | Warlord Titan | 1 | 3,500 |
| Chaos Titan Legions | Chaos Reaver Titan | 1 | 2,200 |
| Chaos Titan Legions | Chaos Warbringer Nemesis Titan | 1 | 2,600 |
| Chaos Titan Legions | Chaos Warhound Titan | 1 | 1,100 |
| Chaos Titan Legions | Chaos Warlord Titan | 1 | 3,500 |

The ALN `[FW]` names are explicit aliases only; faction routing still selects the correct Imperial or Chaos reference. No points are inferred from the catalogue XML.

## Audit statuses

- `verified_match`: exact unit name/alias, model count and supported unit-count band match the official points.
- `mismatch`: a supported official cost exists, but the ALN unit value differs. The delta is ALN minus official.
- `unverifiable_missing_reference`: no official entry is present in the pinned snapshot.
- `unverifiable_missing_faction_reference`: the caller could not identify the unit's faction, so no reference can safely be selected.
- A known faction without a pinned official points page is reported as `unverifiable_missing_reference`, not as a routing failure.
- `unverifiable_model_count`: the reference has no cost for that unit size.
- `unverifiable_unit_ordinal`: the official entry has duplicate-unit pricing bands, but the unit's ordinal is not covered.
- `unverifiable_wargear`: the reference does not establish how the selected wargear affects points.
- Other `unverifiable_*` statuses indicate invalid ALN point or model-count input.

An unverifiable result is not a match and must never be counted as one. In particular, a missing entry is not interpreted as zero points.

## Pricing model

A reference entry can define:

- `costs`: exact cost by model count when the unit has a single unit-price schedule.
- `unitCountCosts`: exact cost by model count and unit ordinal when the official manual prices repeated units differently.
- `wargearPricing`: `included`, `not_applicable`, or an absent/unknown value. The audit will not claim a match for a unit with equipment items if the source does not establish how wargear is priced.

The engine refuses to extrapolate an unsupported model count or unit ordinal. It does not divide, multiply or interpolate points.

## API

`points-audit.js` exports:

- `auditAlnUnitPoints(unit, reference, { unitOrdinal })`
- `auditAlnRosterPoints(units, references, { factionForUnit })`

Mixed-faction rosters must provide a `factionForUnit` resolver (or set `factionId` on each unit) so an Imperial Titan cannot accidentally be checked against the Chaos faction page, or vice versa.

The roster summary reports actual ALN points across the input units, exact matches, mismatches and unverifiable records. `verifiedReferencePointsTotal` sums only entries that have been fully verified; it is not presented as the army total when any units remain unverified.

## Scope and limitations

This is the first slice of the points audit, not a declaration that all ArmyBridge factions have been checked. Only the eight Titan Legions / Chaos Titan Legions datasheet rows above are currently in the pinned reference snapshot. The existing Titan integration fixtures prove the 4,600-point Imperial Titan sample and the 1,100-point Chaos Warhound sample against Games Workshop's published values.

The audit is now included in the automatic multi-faction and uploaded single-catalogue preview responses. The browser displays aggregate verified/mismatch/unverifiable counts and a status line beside each unit. Automatic previews use the resolver's per-unit faction IDs. Uploaded previews use an exact root catalogue ID recorded in the official snapshot. If report alignment is not exact, positional faction routing is refused.

The audit remains informational: it does not change the preview's `ok` value, catalogue readiness, download eligibility, ALN points or ROSZ costs. A mismatch or missing official reference does not block a technically valid export. Before wider rollout, every faction page needs a dated official snapshot, exact aliases, model-size tiers, duplicate-unit tiers and wargear pricing coverage. Export policy for mismatches and unverifiable units should remain explicit rather than silently blocking all existing conversions.
