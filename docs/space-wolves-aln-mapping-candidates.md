# Space Wolves ALN mapping candidates

## Source roster

- Public list: [Space Wolves V11 by Alexandre63](https://40k.armylistnetwork.com/liste-2092760-v11.html)
- Source author: Alexandre63
- The source page was listed as modified on **14 October 2026** in the fixture registry.
- Roster total: **1,995 points / 59 models / 16 parsed card records**.
- The captured HTML snapshot and source attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue inputs

- Chapter root: `tests/fixtures/space-wolves-11e/Imperium - Space Wolves.cat`
  - Parsed root name: `Imperium - Adeptus Astartes - Space Wolves`
  - Catalogue ID: `94bb-3284-ee14-57a1`
- Shared entries: `tests/fixtures/space-wolves-11e/Imperium - Space Marines shared subset.cat`
- Game system: `tests/fixtures/space-wolves-11e/Warhammer 40,000.gst`
- Community source: `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, commit `3020ada1eab676da822502293880cc0828835bc8`, CC BY 4.0.
- The chapter catalogue imports root entries from the shared Space Marines catalogue. Its eleven chapter-linked roster targets are stored in that shared catalogue rather than directly in the Space Wolves XML.
- The shared Space Marines fixture is a reduced working subset. It contains the eleven chapter-linked roots used by this ALN roster, plus Ballistus and Brutalis Dreadnoughts, and their recursively linked model and wargear dependencies. It is not the full upstream Space Marines catalogue.
- Fixture provenance and the reduction boundary are documented in `tests/fixtures/space-wolves-11e/ATTRIBUTION.md`.

## Resolver outcome

**11 of 16 card records are ready.** All 16 records route to the correct Space Wolves chapter or shared Space Marines catalogue entry. Five records remain blocked by concrete profile or wargear-allocation conflicts.

Ready card records:

| ALN entry | Count | Resolved catalogue entry |
|---|---:|---|
| [SW] Björn Main Funeste | 1 | Bjorn the Fell-Handed |
| [SW] Chasseurs Gris | 1 | Grey Hunters |
| [SW] Prêtre Loup | 1 | Wolf Priest |
| [SW] Griffes Sanglantes | 1 | Blood Claws |
| [SW] Ragnar Blackmane | 1 | Ragnar Blackmane |
| [SW] Preneurs de Têtes Gardes Loups | 2 | Wolf Guard Headtakers |
| [SW] Loups Fenrissiens | 2 | Fenrisian Wolves |
| Dreadnought Ballistus | 1 | Ballistus Dreadnought |
| Dreadnought Brutalis | 1 | Brutalis Dreadnought |

The 16-card integration regression confirms that the two Wolf Guard Headtaker units can be resolved as one shield-bearing model and two paired-master-crafted-weapon models, with the corresponding Storm Shield alias.

### 1. [SW] Scouts Space Wolves

The parser now recovers the explicit `.figs` model labels and the remaining unit composition:

| ALN model label | Count | Catalogue model |
|---|---:|---|
| Chef de Meute Scout | 1 | Wolf Scout Pack Leader |
| Loup de Chasse | 1 | Hunting Wolf |
| Scouts Space Wolves | 4 | Wolf Scout |

The loadout data itself still does not resolve safely:

- ALN `Couteau de combat`: Melee, A4, WS3+, S4, AP-1, D1.
- Pinned catalogue `Combat Knife`: Melee, A4, WS3+, S5, AP-1, D1.

The Strength characteristic differs, so the knife is rejected rather than accepted by name alone. The four Wolf Scouts' Plasma Pistol loadout also matches two distinct catalogue parent choices: one composite includes a once-per-battle Haywire Mine, the other does not. The ALN card does not provide a model-level equipment selection that distinguishes these two bundles. The record therefore remains blocked with `unmatched_equipment` and `ambiguous_equipment`.

### 2. [SW] Terminators Gardes Loups (two cards)

Both five-model cards remain blocked. The named Pack Leader `.figs` section lists Storm Bolter, Master-crafted Power Weapon and Storm Shield together, but the pinned catalogue restricts its Wargear 1 group to one parent choice at a time. The catalogue's legal composite options separate the Master-crafted weapon + Storm Bolter bundle from the Master-crafted weapon + Storm Shield bundle.

The four standard Wolf Guard Terminators also have two constrained wargear slots. The aggregate ALN quantities (three Storm Bolters, one Assault Cannon, four Storm Shields and four Master-crafted Power Weapons) do not provide a unique legal partition of those two slots across all four models. The resolver preserves the ambiguity and does not fabricate per-model combinations.

### Independent Clink source: five-model Wolf Guard Terminators

The public [Clink "Armée Principale Space Wolves" list](https://40k.armylistnetwork.com/liste-1697442-armee_principale_space_wolves.html), marked by ALN as modified on 16 December 2026, supplies a second source for this datasheet. Its five-model card explicitly names one Pack Leader and gives that model a Storm Bolter and Master-crafted power weapon in its `.figs` block. The squad-level equipment text contains the same two labels without quantities; the parser correctly treats each unnumbered item as one, not as four copies for the generic models. The source therefore confirms the named Pack Leader's loadout but does not identify legal Wargear 2 choices for the other four models. The new production regression checks the 1+4 model split and verifies that the card remains blocked instead of guessing those four selections.

This Clink card is a separate diagnostic sample and does not alter the Alexandre63 roster's measured **11 ready / 5 blocked** result.

### 3. [SW] Logan Grimnar

The Axe Morkai and Tyrnak/Fenrir selections resolve. The source typo in the ALN profile label `Tymak et Fenrir` is explicitly mapped to the catalogue's `Tyrnak and Fenrir` profile.

The remaining Storm Bolter is intentionally rejected:

| Characteristic | ALN: Bolter Tempête | Pinned catalogue: Storm Bolter |
|---|---:|---:|
| Range | 24" | 24" |
| Attacks | 2 | 2 |
| Hit | 3+ | 2+ |
| Strength | 5 | 5 |
| AP | -1 | -1 |
| Damage | 1 | 1 |

The BS characteristic differs, so a name alias must not make these profiles equivalent.

### 4. [SW] Arjac Rockfist

The ALN `Marteau à Ennemis` is not equivalent to the pinned catalogue `Foehammer`:

| Mode | Characteristic | ALN | Pinned catalogue |
|---|---|---:|---:|
| Ranged | Range | 6" | 9" |
| Ranged | Strength | 8 | 10 |
| Melee | Attacks | 5 | 5 |
| Melee | Strength | 8 | 10 |
| Both | AP / Damage | -2 / 3 | -2 / 3 |

The resolver therefore leaves the weapon unmatched rather than silently accepting a different profile.

## Validation boundary

- `tests/space-wolves-catalogue.integration.test.js` validates the Alexandre63 source totals, 16-card expansion, chapter-root routing and Scout model composition, and also checks Clink's independently sourced five-model Terminator card with its named Pack Leader and four deliberately unallocated standard models.
- The same integration test locks the exact **11 ready / 5 blocked** result, including both ready Headtaker cards and the expected blockers for Scouts, both Wolf Guard Terminator cards, Logan and Arjac.
## ROSZ export boundary

The complete 16-card roster is **not exportable** while five records remain blocked by incompatible weapon profiles or ambiguous model-level wargear allocation. The production all-or-nothing gate rejects the full list rather than silently dropping those cards.

A diagnostic archive containing the **11 fully resolved selections** now passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the Warhammer 40,000 game-system ID, Space Wolves root catalogue ID and revision, all eleven ready top-level selections including the two Wolf Guard Headtakers and two Fenrisian Wolves records, and preservation of the multi-model Headtaker selection hierarchy. The five blocked records are excluded. This subset is a diagnostic artifact, not the complete submitted army.

## Automated validation

The regression is in `tests/space-wolves-catalogue.integration.test.js`. The latest complete branch workflow passed **484/484 tests, 0 failures and 0 skipped**: [GitHub Actions run #52584918132](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52584918132), on test commit [`25b4b4e`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/25b4b4e75aa1b008c74d53cc8a091ab515e0f9cd). It includes the Clink source-backed Wolf Guard Terminator allocation refusal regression.

- YellowScribe import and model generation in Tabletop Simulator have not been manually tested. Space Wolves remains **In progress** until the source/catalogue conflicts are resolved and the five-unit manual acceptance batches are completed.
