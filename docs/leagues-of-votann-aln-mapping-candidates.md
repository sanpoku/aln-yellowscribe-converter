# Leagues of Votann ALN mapping candidates

## Source roster and measured totals

- Public ALN source: [Leagues of Votann : 2000p par Lùmiel](https://40k.armylistnetwork.com/liste-2122632-2000p.html).
- Author shown on the source page: Lùmiel.
- The page carries a modification label of 21 December; the year is not displayed. The fixture was captured on 26 December 2026.
- The roster heading advertises 2,000 points, but the explicit ALN footer reports **1,905 points / 63 models / 18 card records**, with 95 points remaining. The parser regression deliberately uses the footer totals rather than the rounded heading.
- The HTML fixture and source attribution are recorded in `tests/fixtures/ALN-SOURCES.md`. The source page's licence is Creative Commons Attribution-NonCommercial-ShareAlike 3.0 (CC BY-NC-SA 3.0).

## Pinned catalogue

The integration tests use the unmodified Leagues of Votann catalogue from [40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to source commit `3020ada1eab676da822502293880cc0828835bc8` (`bsdata-v1.6.2`):

- Root file: `Leagues of Votann.cat`.
- Root catalogue: `Xenos - Leagues of Votann`, ID `f616-3f08-ee8e-3349`, revision `10602`.
- Linked library: `Unaligned Forces.cat`, ID `581a-46b9-5b86-44b7`.
- Game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`, revision `10602`.
- The linked Unaligned Forces file is included as a library dependency only; it is not treated as a standalone faction root.
- Catalogue provenance and CC BY 4.0 attribution are recorded in `tests/fixtures/leagues-of-votann-11e/ATTRIBUTION.md`.

## Verified resolver outcome

**9/18 card records ready.** The following nine selections resolve to the pinned catalogue without blocking issues:

| ALN card | Catalogue target | Count | Result |
|---|---|---:|---|
| Champion Einhyr | Einhyr Champion | 1 | Ready |
| Stratège Memnyr | Memnyr Strategist | 1 | Ready |
| Sagitaur | Sagitaur | 1 | Ready |
| Tonnekogs Brôkhyr | Brôkhyr Thunderkyn | 2 | Ready; both source cards remain distinct |
| Trembleterres Cthoniens | Cthonian Earthshakers | 1 | Ready |
| Forteresse Mobile Hekaton | Hekaton Land Fortress | 2 | Ready; both source cards remain distinct |\n| Porteur Kapricus | Kapricus Carrier | 1 | Ready; exact weapon profiles distinguish it from the similarly statlined Kapricus Defender |

The remaining nine card records are blocked:

| ALN card | Resolver outcome | Reason |
|---|---|---|
| Buri Aegnirssen | Matched, not ready | Autoch-pattern bolt pistol and Fléau do not both resolve to compatible catalogue options/profiles. The translated pistol alias alone does not remove the profile conflict. |
| Maître-Fer Brôkhyr | Matched, not ready | The Brôkhyr Iron-master unit alias resolves, but the Assistant Cognat de Fer and three E-COG models do not have a unique catalogue model allocation. The resulting model counts also fail the catalogue's five-model composition constraint. |
| Guerriers Âtrekogs, first card | Matched, not ready | Bolter, Autoch pistol and close-combat weapon quantities cannot be assigned uniquely between the Theyn and the nine standard Hearthkyn Warriors from the aggregate ALN card. |
| Guerriers Âtrekogs, second card | Matched, not ready | Same unresolved Theyn/standard Warrior equipment ownership as the first card. |
[REMOVE_KAPRICUS_BLOCKER]
| Âtregardes Einhyrs, first card | Matched, not ready | Plasma gun, exoarmour grenade launcher and concussion gauntlet quantities are ambiguous between the Hesyr and four standard Hearthguard. |
| Âtregardes Einhyrs, second card | Matched, not ready | Same unresolved Hesyr/standard Hearthguard equipment ownership as the first card. |
| Beserks Cthoniens, first card | Matched, not ready | The Heavy plasma axe label maps to two catalogue entry IDs; the source data does not identify a unique parent option. |
| Beserks Cthoniens, second card | Matched, not ready | Same duplicate Heavy plasma axe catalogue-option ambiguity as the first card. |
| Pionniers Hernkogs | Matched, not ready | The Bolt revolver name candidate does not establish a profile-compatible catalogue match for the source Revolver bolter. |

## Faction-scoped aliases

The Votann alias block is isolated under the normalized faction key `xenos leagues of votann`. It includes:

- Unit aliases: `Maître-Fer Brôkhyr` to `Brôkhyr Iron-master`, and `Porteur Kapricus` to `Kapricus Carrier`.
- Model aliases: `Guerriers Âtrekogs` to `Hearthkyn Warrior`, and `Âtregardes Einhyrs` to `Einhyr Hearthguard`.
- Equipment translations for the Weavefield crest, Panspectral Scanner, Autoch-pattern bolt pistol and Bolt revolver candidates.\n- Kapricus translations: `Autocanon à magna-bobine` to `Magna-coil autocannon`, `Autocanon à magna-bobine jumelé` to `Twin magna-coil autocannon`, and `Coque blindée` to `Armoured hull`. For this unit only, the resolver may select the declared default composite parent when the complete ALN inventory exactly matches every child option and quantity.

The Einhyr Champion's Weavefield crest and both Hekaton Panspectral Scanner selections are preserved in the successful export. The Kapricus Carrier mapping is backed by all three ALN weapon profiles: the Carrier and Defender have identical unit characteristics, but only the Carrier supports the complete Armoured hull / Magna-coil autocannon / Twin magna-coil autocannon inventory. Its catalogue default bundle is selected only when that inventory is exact, and the optional Smoke Launcher is not added. The other aliases do not override contradictory source profiles or ambiguous model/equipment ownership. In particular, they do not make Buri Aegnirssen or the Hernkyn Pioneers ready.

## ROSZ export boundary

The complete 18-card roster is **not exportable** while nine records remain blocked. The production all-or-nothing gate rejects the full resolution rather than silently dropping unresolved selections.

A diagnostic archive containing the **nine fully resolved selections** now passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the Warhammer 40,000 game-system ID, the Votann root catalogue ID and revision, all nine top-level selections, both Brôkhyr Thunderkyn records, both Hekaton Land Fortress records, the Kapricus Carrier's three exact equipment selections, the absence of the optional Smoke Launcher, and the nested Weavefield crest and Panspectral Scanner selections. Negative cases confirm that a missing equipment item or an unknown extra item blocks the Kapricus mapping. This subset is a diagnostic artifact, not the complete submitted army.

## Automated validation

The source-backed regression is in `tests/leagues-of-votann-catalogue.integration.test.js`. It covers the measured ALN footer totals, repeated card preservation, faction routing, the pinned root and linked library, the nine ready resolutions, explicit blocker codes, successful partial ROSZ serialization, and rejection of the full roster.

The latest full regression workflow passed **501/501 tests, 0 failures and 0 skipped** on code/test commit [`1a3ad1b`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/1a3ad1b8d174743f57a7b5b6fd75f2aee124c460): [Converter tests run #52814289844](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52814289844). The independent faction catalogue audit also passed: [run #52814289847](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52814289847).

## Remaining scope

This report covers one public ALN list, not the full Votann unit, detachment, enhancement or equipment option space. Leagues of Votann remains **In progress** pending broader source coverage and resolution of the nine remaining source-specific blockers. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
