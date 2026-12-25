# Grey Knights ALN mapping candidates

## Source roster

- Primary current source: [Grey Knights V11.2 par Alexandre63](https://40k.armylistnetwork.com/liste-2120229-v11_2.html)
- Source page date: listed as modified **15 December 2026** in the source search and fixture registry.
- Roster total: **2,000 points / 45 models / 12 parsed card records**.
- The previous Pandeus V11 roster remains as a historical compatibility fixture. Its older Storm Bolter profile reports Strength 4 / AP 0, which conflicts with the pinned 11th-edition catalogue profile, Strength 5 / AP -1. It is not used as the primary current acceptance sample.
- Both captured HTML fixtures and source-page attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue inputs

- Chapter root: `tests/fixtures/grey-knights-11e/Imperium - Grey Knights.cat`
  - Parsed root name: `Imperium - Grey Knights`
  - Catalogue ID: `50c4-3e83-fe54-97c4`
- Shared library fixture: `tests/fixtures/grey-knights-11e/Imperium - Agents of the Imperium library subset.cat`
- Game system: `tests/fixtures/grey-knights-11e/Warhammer 40,000.gst`
- Community source: `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, commit `3020ada1eab676da822502293880cc0828835bc8`, CC BY 4.0.
- The Agents of the Imperium library is a reduced working subset for the legacy Eversor compatibility fixture, not the complete upstream library.
- Catalogue provenance and the reduction boundary are recorded in `tests/fixtures/grey-knights-11e/ATTRIBUTION.md`.

## Resolver outcome

**4 of 12 card records are ready.** All twelve ALN cards route to the Grey Knights chapter catalogue, but eight remain blocked by profile contradictions or unresolved model-level equipment allocation.

Ready card records:

| ALN entry | Catalogue entry | Resolved equipment |
|---|---|---|
| Grand Maître en Cuirasse Nemesis | Grand Master in Nemesis Dreadknight | Heavy incinerator, Heavy psycannon, Nemesis daemon greathammer |
| Grand Maître Voldus | Grand Master Voldus | Storm bolter, Searing Purity, Malleus Argyrum |
| Meneur : Castellan Crowe | Castellan Crowe | Storm bolter, Purifying Flame, Black Blade of Antwyr |
| Cuirassier Nemesis | Nemesis Dreadknight | Gatling psilencer, Heavy incinerator, Nemesis daemon greathammer |

The other eight records remain blocked:

| ALN entries | Current diagnostic | Why the resolver does not export them |
|---|---|---|
| Three Escouade d'Incursion cards | `ambiguous_equipment` and `catalogue_constraints_or_warnings` | Storm bolter quantities are not tied to a specific Justicar/Grey Knight bearer. Psycannon and the additional close-combat-weapon row must also fit mutually exclusive catalogue wargear groups. Aggregate card totals do not identify a unique per-model allocation. |
| Two Escouade Paladin cards | `unresolved_models` and `unmatched_equipment` | Each ALN card gives one generic five-model Paladin row, while the catalogue distinguishes Paragon, Paladin and Ancient model entries with different wargear groups. The banner, Narthecium and special-weapon quantities do not identify a unique bearer composition. |
| Archiviste de Confrérie | `unmatched_equipment` | The catalogue root is correctly identified as Brotherhood Librarian and Vortex of Doom matches. Two weapon profiles disagree: the ALN Storm bolter is BS 3+, while the catalogue Brotherhood Librarian Storm bolter is BS 2+; the ALN Nemesis force weapon is A3 / WS3+, while the catalogue profile is A4 / WS2+. These are real stat differences, not translation differences, so the card stays blocked. |
| Two Escouade Purificator cards | `ambiguous_equipment` and `catalogue_constraints_or_warnings` | The catalogue distinguishes Knight of the Flame and Purifier models, and its special-weapon packages are mutually exclusive. The ALN roster reports aggregate Storm bolter, Incinerator, Purifying Flame and Nemesis force weapon counts without identifying which Purifier carries each replacement loadout. |

The current source's ordinary Storm bolter rows on the other Grey Knights entries match the 11th-edition catalogue. The Librarian mismatch is specific to the Brotherhood Librarian profile in the pinned catalogue; the resolver does not weaken profile matching to make the name fit.

## Validation boundary

- `tests/grey-knights-alexandre63-catalogue.integration.test.js` validates the source totals, 12-card count, 45 models, faction routing, the four ready cards, and the eight deliberately blocked cards.
- `tests/grey-knights-catalogue.integration.test.js` retains the older Pandeus roster as a historical profile-compatibility regression.
- The full branch suite passed **291/291 tests, 0 failures**, including the current Grey Knights 4/12 readiness boundary: [workflow run 51846178238](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51846178238). This run tested code commit `59f1b6e8ae165ad149c7d5ff7fee191ec0dd29e8`; the subsequent commits only updated this faction report and the coverage matrix.
- A full 12-card ROSZ export is not produced: the converter correctly rejects this roster while eight cards remain unresolved. No partial roster is presented as YellowScribe-ready.
- YellowScribe import and model generation in Tabletop Simulator have **not** been manually tested. The faction remains **In progress** until the remaining profile/model-allocation blockers are resolved and the five-unit manual acceptance batches are completed.
