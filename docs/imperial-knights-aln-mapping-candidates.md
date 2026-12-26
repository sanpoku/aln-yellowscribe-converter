# Imperial Knights ALN mapping candidates

## Source roster and measured totals

- Public list: [Imperial Knights : V11](https://40k.armylistnetwork.com/liste-2023500-v11.html), by Xiomenak.
- Retained parser fixture: `tests/fixtures/aln-imperial-knights-xiomenak-v11.html`.
- Measured total: **1,990 points / 9 ALN units / 9 models**. The report and regression test use the measured card costs, not a rounded 2,000-point target.
- Each card has one model, so this source does not require expansion of mixed squad compositions.

## Pinned catalogue

The tests use the Imperial Knights root from [`wn-mitch/40kdc-data`](https://github.com/wn-mitch/40kdc-data), source commit `3020ada1eab676da822502293880cc0828835bc8`, pinned at revision **10602**:

- Root: `Imperium - Imperial Knights.cat`, ID `25dd-7aa0-6bf4-f2d5`.
- Linked dependencies: Imperial Knights Library, Adeptus Mechanicus Library, Library - Titans, Agents of the Imperium Library and Unaligned Forces.
- Matching game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`.

Catalogue file provenance and the source project's CC BY 4.0 attribution are recorded in `tests/fixtures/imperial-knights-11e/ATTRIBUTION.md`. The ALN source and its CC BY-NC-SA 3.0 notice are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Resolution outcome

All **9/9** card records route to and match the pinned Imperial Knights root. **7/9** resolve fully. Two cards remain deliberately blocked by weapon-profile contradictions.

| ALN card | Catalogue target | Outcome |
|---|---|---|
| Chevalier Castellan | Knight Castellan | Blocked by both Plasma decimator modes, whose ALN profiles conflict with the catalogue's range and Strength values. Other equipment and the Archeotech Autoloaders enhancement resolve. |
| Chevalier Cerastus Lancier | Cerastus Knight Lancer | Ready. The ALN enhancement Porteur du Calice de Fer is retained as a non-blocking unmatched-enhancement note. |
| Chevalier Destrier | Knight Destrier | Blocked by the Titanic feet Strength mismatch. Frag bombard, Chastiser gatling cannon and Questoris heavy stubber resolve. |
| 4 × Armigère Hastaire | Armiger Warglaive | All four ready with Thermal spear, Meltagun and Reaper chain-cleaver. Both Strike and Sweep weapon profiles are covered. |
| 2 × Armigère Helvérien | Armiger Helverin | Both ready with Armiger autocannon, Meltagun and Armoured feet. |

## Confirmed profile evidence

### Knight Castellan: Plasma decimator

The source has two ALN weapon rows:

| Mode | ALN range | ALN attacks | ALN Strength | ALN AP | ALN damage |
|---|---:|---:|---:|---:|---:|
| Standard | 48" | D6+3 | 8 | -3 | 2 |
| Supercharge | 48" | D6+3 | 9 | -4 | 3 |

The pinned catalogue's corresponding options are:

| Mode | Catalogue range | Catalogue attacks | Catalogue Strength | Catalogue AP | Catalogue damage |
|---|---:|---:|---:|---:|---:|
| Standard | 36" | D6+3 | 9 | -3 | 2 |
| Supercharge | 36" | D6+3 | 10 | -4 | 3 |

Both modes disagree on range and Strength. The French equipment alias may identify the catalogue option name, but it does not override the mismatched weapon profiles. The Castellan remains blocked, and no fabricated selection or profile substitution is applied.

### Knight Destrier: Titanic feet

ALN lists Titanic feet at **A4 / WS4+ / S7 / AP-1 / D2**. The pinned catalogue profile is **A4 / WS4+ / S8 / AP-1 / D2**. Strength is the only listed characteristic that differs, but this is sufficient to reject the equipment selection.

## Alias and regression coverage

All unit, model and equipment aliases are scoped to the normalized Imperial Knights root key `imperium imperial knights`. The regression test checks all nine routed cards, the seven ready outcomes, and the precise profile differences that keep Castellan and Destrier blocked.

The French weapon aliases include Twin meltagun, Shieldbreaker missile launcher, Twin siegebreaker cannon, Plasma decimator, Volcano lance, Titanic feet, Cerastus shock lance, Frag bombard, Chastiser gatling cannon, Questoris heavy stubber, Thermal spear, Meltagun, Reaper chain-cleaver, Armiger autocannon and Armoured feet. The Plasma decimator and Reaper chain-cleaver aliases retain their separate firing or melee modes as profile evidence.

## Automated validation

The full branch workflow passed at code/test commit `90620132201bff774ec3aa39995b52473b517fe0`: **309 tests passed, 0 failed** ([GitHub Actions run #51868595862](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51868595862)). The Imperial Knights integration tests verify all nine card records, the seven ready outcomes, the exact Plasma decimator and Titanic feet profile conflicts, full-roster ROSZ rejection, and successful serialization of the seven-card validated subset.

## Remaining scope

This is one source-backed roster, not proof that every Imperial Knights unit, detachment, enhancement or equipment variant has been covered. **Imperial Knights remains In progress** in the faction matrix. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction-wide mapping phase is complete.
