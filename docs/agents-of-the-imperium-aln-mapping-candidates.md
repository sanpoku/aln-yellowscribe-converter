# Agents of the Imperium ALN mapping candidates

## Source roster

This first Agents of the Imperium integration case uses the public Pandeus Grey Knights V11 list:

- ALN page: https://40k.armylistnetwork.com/liste-2021797-gk_v11.html
- Existing captured source fixture: `tests/fixtures/aln-grey-knights-pandeus-v11.html`
- The Pandeus ALN page lists **1,975 points / 46 models / 14 parsed card records**. Its Eversor Assassin is a distinct **110-point** card tagged with the Agents de l'Imperium faction keyword.
- The Kevtor ALN page is listed as modified 21 June (the year is not shown in the captured heading). Its footer measures **1,985 points / 40 models / 10 independent units**. The parser retains **11 card records** because one attached character is a separate ALN record; it includes a **100-point Callidus Assassin** tagged with the Agents de l'Imperium keyword.
- Both captured HTML fixtures are public user-created ALN lists. Their original pages and authors are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The dedicated root is `Imperium - Agents of the Imperium.cat`:

- Root catalogue ID: `b00-cd86-4b4c-97ba`
- Revision: `10602`
- Source repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Pinned source commit: `3020ada1eab676da822502293880cc0828835bc8`
- Release: `bsdata-v1.6.2`
- Data licence: CC BY 4.0

The test pack uses the dedicated Agents root and the same pinned Agents library subset already used by the Grey Knights compatibility fixture. That subset contains the Eversor model and its linked equipment options.

## Verified mapping

The ALN card is routed by its `Agents de l'Imperium` keyword to the stable faction ID `agents-of-the-imperium`, not to the Grey Knights root.

The scoped aliases are deliberately narrow:

| ALN label | Catalogue entry |
|---|---|
| Assassin Eversor | Eversor Assassin |
| Pistolet Executioner | Executioner pistol |
| Épée énergétique et neuro-gantelet | Power sword and neuro gauntlet |
| Assassin Callidus | Callidus Assassin |
| Neuro-lacérateur | Neural shredder |
| Épée de phase et lames empoisonnées | Phase sword and poison blades |

The source and pinned catalogue agree on the Eversor Unit profile and both weapon profiles. The ALN cost of 110 points is retained in the serialized roster selection.

## Multi-root ROSZ validation

The integration tests resolve both complete source lists as mixed rosters with two catalogue roots. They confirm that the Eversor and Callidus are each the sole Agent card in their respective list, route by the per-unit Agents keyword, resolve their Unit profiles and full weapon sets, and appear under the dedicated Agents root in partial ROSZ archives. Their ALN card costs (110 and 100 points) are retained in the serialized selections.

This remains a partial roster export: unresolved cards in the Grey Knights force are not silently dropped in the production all-or-nothing path.

## Automated validation

The regression is implemented in `tests/agents-of-the-imperium-catalogue.integration.test.js`. It checks that the ALN per-unit keyword routes to the dedicated Agents root, the Eversor and its two weapons resolve, the partial ROSZ preserves a separate Agents force and the 110-point card cost, and the complete-roster gate rejects the unresolved mixed list.

- Focused faction-routing checks: [run #51945948595](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51945948595), successful.
- Complete branch suite: **345/345 tests passed, 0 failures**, [run #51946064071](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51946064071), on test commit [`9b80c71`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/9b80c71e96ee6aa96ef789b978f3601d4af0e4b9).

## Automated validation

The regressions are implemented in `tests/agents-of-the-imperium-catalogue.integration.test.js`. They cover the Pandeus Eversor and Kevtor Callidus source cards, per-unit faction routing, profile-accurate equipment selection, independent Agents-root serialization, preserved ALN points and the all-or-nothing full-roster gate.

The complete branch suite passed **346/346 tests, with 0 failures**: [run #51947106501](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51947106501), on test commit [`1111e50`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/1111e50170b1670bafd37ce7b4f98d297292fe31).

## Remaining scope

Eversor and Callidus are the first two source-backed Agent datasheets validated. Culexus, Vindicare, Inquisitors, Rogue Traders, Imperial Navy, Arbites, Sisters of Silence, and other Agents units remain in progress. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
