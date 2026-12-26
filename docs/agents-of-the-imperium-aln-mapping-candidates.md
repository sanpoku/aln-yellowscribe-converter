# Agents of the Imperium ALN mapping candidates

## Public ALN source cards

Three public ALN snapshots currently provide verified Agents of the Imperium cards:

| Source list | ALN context | Card under test | Source status |
|---|---|---|---|
| [Pandeus Grey Knights V11](https://40k.armylistnetwork.com/liste-2021797-gk_v11.html) | 1,975 pts / 46 models / 14 parsed card records | Eversor Assassin, 110 pts | Page date shown as 11 June; year not displayed |
| [Kevtor Meta GK](https://40k.armylistnetwork.com/liste-1944189-meta_gk.html) | 1,985 pts / 40 models / 10 footer units; parser retains 11 card records including an attached character | Callidus Assassin, 100 pts | Page date shown as 21 June; year not displayed |
| [Morrdred Test Imperial Agents V10 Codex](https://40k.armylistnetwork.com/liste-1662489-test_imperial_agents_v10_codex.html) | 2,005 pts (5 over) / 77 models / 20 footer units | Inquisitrice Draxus, 75 pts | Modified 2 September 2024 |
| [DreamIsCollapsing Sororitas AoP 2026](https://40k.armylistnetwork.com/liste-1969635-aop_2026.html) | 2,600 pts (600 over) / 99 models / 22 footer units | Vindicare Assassin, 110 pts | Modified 14 February; year not displayed |

The first two cards are integrated into mixed Grey Knights rosters. Morrdred's older list is retained only as a **historical profile-compatibility source**: the Draxus test isolates its one card and does not treat the 2,005-point list as a current, fully exportable army. The captured source pages and authors are registered in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The dedicated root is `Imperium - Agents of the Imperium.cat`:

- Root catalogue ID: `b00-cd86-4b4c-97ba`
- Revision: `10602`
- Source repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Pinned source commit: `3020ada1eab676da822502293880cc0828835bc8`
- Release: `bsdata-v1.6.2`
- Data licence: CC BY 4.0

The integration pack uses the dedicated Agents root and a deliberately reduced library subset. It contains only the shared catalogue entries and dependencies required by the verified cards; it is not the complete upstream Agents library.

## Verified mappings

All three cards are routed to stable faction ID `agents-of-the-imperium` by their per-unit `Agents de l'Imperium` keyword, not by inheriting the surrounding army's faction root.

| ALN label | Catalogue entry | Verified card |
|---|---|---|
| Assassin Eversor | Eversor Assassin | Eversor |
| Pistolet Executioner | Executioner pistol | Eversor |
| Épée énergétique et neuro-gantelet | Power sword and neuro gauntlet | Eversor |
| Assassin Callidus | Callidus Assassin | Callidus |
| Neuro-lacérateur | Neural shredder | Callidus |
| Épée de phase et lames empoisonnées | Phase sword and poison blades | Callidus |
| Inquisitrice Draxus | Inquisitor Draxus | Draxus |
| Chantedeuil | Dirgesinger | Draxus |
| Tempête psychique | Psychic Tempest | Draxus |
| Gantelet énergétique | Power fist | Draxus |
| Assassin Vindicare | Vindicare Assassin | Vindicare |
| Fusil Exitus | Exitus rifle | Vindicare |
| Pistolet Exitus | Exitus pistol | Vindicare |
| Couteau de combat de Vindicare | Vindicare combat knife | Vindicare |

The Eversor and Callidus tests compare their ALN model/weapon profiles with the pinned catalogue and preserve their 110- and 100-point card costs in separate multi-root partial ROSZ archives. The Draxus test verifies all three weapon mappings and the 75-point card cost. The Vindicare test verifies all three Exitus/knife weapon mappings and the 110-point card cost. Both Draxus and Vindicare create complete one-card ROSZ files under the native Agents root.

## Export boundaries

The Eversor and Callidus source lists contain other unresolved Grey Knights cards. Their tests serialize only the resolver-approved selections and assert that the production all-or-nothing gate rejects the incomplete full rosters. These partial archives are diagnostic subsets, not the complete submitted armies.

The Morrdred Draxus case is narrower: it isolates Draxus from a 2024 2,005-point Agents list. It proves that this historical card's Unit profile and three weapon profiles map to the pinned catalogue, but it does not claim that the rest of that old Agents roster is resolved or suitable for V11 export.

## Automated validation

The regressions are implemented in `tests/agents-of-the-imperium-catalogue.integration.test.js`. They cover per-unit faction routing, profile-accurate equipment selection, separate Agents-root serialization, preserved ALN points and the all-or-nothing gate for incomplete mixed lists.

- Focused catalogue pipeline: **49/49 tests passed**.
- Focused ALN converter suite: **61/61 tests passed**.
- Complete branch suite: **348/348 tests passed, 0 failures**, [run #51951714446](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51951714446), on test commit [`7f6ef29`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/7f6ef29f3901c7657f472799e2871fe37f0aaa94).

No manual YellowScribe or Tabletop Simulator acceptance is claimed.

## Remaining scope

Only these three card datasheets have source-backed coverage so far. Culexus, Vindicare, further Inquisitors, Rogue Traders, Imperial Navy, Arbites, Sisters of Silence, and other Agents units remain in progress.
