# World Eaters ALN mapping candidates

## Source roster and measured totals

- Public list: [World Eaters : 2000 we v11 1ere](https://40k.armylistnetwork.com/liste-2027815-2000_we_v11_1ere.html), by Hull.
- Retained parser fixture: `tests/fixtures/aln-world-eaters-hull-v11.html`.
- The page title advertises **2,000 points**, but the explicit card costs and footer both measure **1,800 points**, with **200 points remaining, 55 models and 9 ALN units**. The integration test asserts the measured 1,800-point figure, not the title.
- Second public list: [World Eaters : V11](https://40k.armylistnetwork.com/liste-2051377-v11.html), by Alexandre63; fixture `tests/fixtures/aln-world-eaters-alexandre63-v11.html`.
- The Alexandre63 page contains **13 card records / 54 models**, with a measured sum of **1,990 points**. The parser preserves three distinct 10-model Berzerker squads and two separate Chaos Rhinos.
- For Hull's first roster, the parser expands the two `[2X]` markers into two Octoliés records and two Ferrocerberus records. Together with the three separately represented attached leaders, its nine ALN units produce **12 parsed card records / 55 models**. This expansion belongs to the Hull fixture, not the Alexandre63 roster.
- Source URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`. The ALN page carries the site's CC BY-NC-SA 3.0 notice; the fixture retains the list table for parser and resolver regression tests.

## Pinned catalogue

The tests use the World Eaters root from `40kdc-data` source commit `3020ada1eab676da822502293880cc0828835bc8`, pinned at revision **10602**:

- Root: `Chaos - World Eaters.cat`, ID `df9a-59b2-f464-59ad`.
- Linked dependencies: World Eaters Library, Chaos Knights Library, Library - Titans, Library - Astartes Heresy Legends and Unaligned Forces.
- Matching game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`.

Catalogue file provenance and the source project's CC BY 4.0 attribution are recorded in `tests/fixtures/world-eaters-11e/ATTRIBUTION.md`.

## Resolution outcome


The original Hull roster resolves **12/12 card records**. The second Alexandre63 roster resolves **8/13**; five cards remain blocked by source/profile or catalogue-equipment conflicts. Across both source rosters, **20/25 card records are ready**.

| ALN card | Catalogue target | Verified composition and selected equipment |
|---|---|---|
| Prince Démon de Khorne | Daemon Prince of Khorne | Infernal cannon; Hellforged weapons with both Sweep and Strike profiles; Gateways to Glory |
| Berzerks de Khorne (20) | Khorne Berzerkers | 1 Khorne Berzerker Champion + 19 Khorne Berzerkers; Bolt pistol and Chainblade assigned to the correct models |
| Seigneur sur Juggernaut | Lord on Juggernaut | Plasma pistol; Bladed horn; Exalted chainblade; Archslaughterer |
| Berzerks de Khorne (10) | Khorne Berzerkers | 1 Khorne Berzerker Champion + 9 Khorne Berzerkers; Bolt pistol and Chainblade assigned to the correct models |
| Khârn le Félon | Khârn the Betrayer | Plasma pistol and Gorechild |
| Chakhals (10) | Jakhals | 1 Dishonoured with Paired manglers + 9 Jakhals with Autopistols and Chainblades |
| Octoliés (first `[2X]` copy) | Eightbound | 1 Eightbound Champion + 2 Eightbound, all with Chainblades |
| Octoliés (second `[2X]` copy) | Eightbound | 1 Eightbound Champion + 2 Eightbound, all with Chainblades |
| Octoliés Exaltés | Exalted Eightbound | 1 Exalted Eightbound Champion + 2 Exalted Eightbound, all with Chainblades |
| Occilié | Slaughterbound | Lacerator and daemonic claw; Berzerker Glaive |
| Ferrocerberus (first `[2X]` copy) | Maulerfiend | Lasher tendrils and Maulerfiend fists |
| Ferrocerberus (second `[2X]` copy) | Maulerfiend | Lasher tendrils and Maulerfiend fists |

The ALN page counts nine army units in its footer, while the parser deliberately preserves the three attached leaders as separate card records. The test therefore checks the footer's model/point totals and independently checks the expanded 12-record card structure.

## Alias and profile evidence

All French-to-catalogue aliases are scoped to the normalized World Eaters root key `chaos world eaters`; they do not alter mappings for other Chaos factions.

- Unit and model aliases explicitly map the French ALN labels to the pinned English catalogue entries. The test covers the Khorne Berzerker Champion / standard Berzerker split, the Dishonoured / Jakhal split, and both Eightbound champion/standard model pairs.
- `Armes infernales` maps to the single `Hellforged weapons` catalogue option only after both ALN profiles are accounted for: Frappe and Balayage.
- `Pistolet à plasma` maps to `Plasma pistol` with both ALN modes, Standard and Surcharge, retained as profile evidence.
- The Berzerker Bolt pistol and Chainblade, the Jakhal Autopistol and Chainblades, and the Eightbound Chainblades are resolved against their weapon profiles, not by translated names alone.
- Aggregate squad equipment is assigned to the catalogue model it belongs to: standard Khorne Berzerkers, Jakhals, Eightbound and Exalted Eightbound. Champion-specific and Dishonoured equipment remains attached to its named model.
- The three source enhancements map to catalogue choices: Gateways to Glory, Archslaughterer and Berzerker Glaive.

The Hull integration test asserts the exact model counts, separate repeated cards, all resolved model/equipment selections, the multi-profile equipment aliases, and a clean resolution report for every one of its 12 records.

## Second source resolution: Alexandre63

<https://40k.armylistnetwork.com/liste-2051377-v11.html> is retained as a second independent source fixture. All **13 cards route to the pinned World Eaters catalogue**; **8 are loadout-ready and 5 remain blocked**.

| Status | ALN card records | Verified result |
|---|---|---|
| Ready (8) | Angron; Khârn le Félon; Seigneur sur Juggernaut; Rhino du Chaos ×2; Chakhals; Octoliés Exaltés; Occilié | Angron's two-mode Samni'arius weapon bundle resolves; both Rhinos resolve their Combi-bolter / Havoc launcher / Armoured tracks package; the Jakhal Icon bearer is represented; Slaughterbound imports Archslaughterer. |
| Blocked (3) | Berzerks de Khorne ×3 | The aggregate and Champion equipment rows still conflict with model-level Wargear maximums; the source Bolt pistol profile is S4/AP0 while the pinned catalogue Bolt pistol is S5/AP-1. The three cards remain fail-closed. |
| Blocked (1) | Maître des Exécutions | The unit and Axe of dismemberment resolve, but the ALN Bolt pistol is BS3+, S4/AP0 versus the catalogue Bolt pistol's BS4+, S5/AP-1. |
| Blocked (1) | Profanateur | Defiler equipment has multiple possible catalogue parent bundles for the Hades lascannon, Heavy baleflamer and Heavy missile launcher; no unique Wargear 2 selection can be inferred. |

**Point-cost caveat:** the source totals 1,990 ALN points, but the pinned catalogue differs on Angron (330 → 350), each 10-model Berzerker squad (170 → 180) and each Chaos Rhino (75 → 80). These known changes add **60 points** before the unresolved Defiler options are priced. The current resolver does not reject a card solely for an ALN/catalogue point difference. The ROSZ serializer writes the point values parsed from ALN and does not reconcile them against the pinned catalogue's selected-unit costs, so the emitted points are not proof of catalogue-cost parity. The second list is therefore a diagnostic source, not a verified point-equivalent export, and its five blocked cards prevent the all-or-nothing export in any case.

## Full ROSZ export validation

The complete Hull roster now passes the production all-or-nothing export path. All **12 resolved card records / 55 models / 1,800 points** are serialized into one `.rosz` archive containing the embedded `.ros` roster. The integration test reopens the ZIP and verifies the Warhammer 40,000 game-system ID, the World Eaters root catalogue ID and revision, all twelve top-level selections (including both Khorne Berzerker squads, both Eightbound selections and both Maulerfiends), and nested equipment such as Hellforged weapons and Berzerker Glaive. No selection is omitted from this source roster.

## Automated validation

The source-backed regressions are in `tests/world-eaters-catalogue.integration.test.js`. The complete branch workflow passed **372/372 tests, 0 failures**: [GitHub Actions run #52114030161](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52114030161), on test commit [`e2ba8c9`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/e2ba8c97cf4599dfc663bbab651b6c2904eacec7). The focused catalogue pipeline suite also passed: [run #52113587523](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52113587523).

## Remaining scope

These two source-backed rosters are not proof that every World Eaters unit, equipment option or detachment combination has been covered. The Hull roster has a complete ROSZ export; the Alexandre63 roster remains blocked on five card records and has known ALN/catalogue point drift. **World Eaters remains In progress** in the faction matrix. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction-wide mapping phase is complete.
