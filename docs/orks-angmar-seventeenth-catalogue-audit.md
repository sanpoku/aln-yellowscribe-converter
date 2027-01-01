# Angmar seventeenth pure Orks source: catalogue audit

## Source and parser result

- Public ALN list: [Orks : 21 novembre 2026 by Angmar](https://40k.armylistnetwork.com/liste-2109438-21_novembre_2026.html).
- Source author: Angmar.
- The list title is dated **21 November 2026**; the page displays a modification date of **18 November** without a year.
- The title advertises **2,000 points** and the actual ALN footer also records **2,000 points / 26 models / 14 units**.
- The semantic HTML source fixture preserves **14 displayed card rows / 26 models / 14 individual parser selections**.
- Archived source: `tests/fixtures/aln-orks-angmar-2109438-21-novembre-2026-v11.html`; source URL, author, dates and ALN CC BY-NC-SA 3.0 attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.
- Permanent parser coverage: `tests/orks-angmar-seventeenth-parser.integration.test.js`.
- Permanent resolver and ROSZ coverage: `tests/orks-angmar-seventeenth-resolver.integration.test.js`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, ID `a55f-b7b3-6c65-a05f`, revision `10602`.

The source is particularly useful because it includes two separate Boss Dresseur cards, two explicitly tagged `[Legends] Boss de Guerre sur Békane` selections, six individual three-model Motards de guerre cards with named Boss Nob equipment, the large Krabouilleur vehicle, and two Blitza-Bomba cards. The six Motards cards preserve two ordinary Warbikers and one Boss Nob each; the named Nob equipment remains attached to its own card.

## Resolver result

**11 of 14 selections are ready; 3 remain blocked.** The verified 11 selections contain **23 models**:

- Ghazghkull Thraka: 1 ready selection.
- Boss Dresseur: 2 separate ready Beastboss selections.
- Motards de guerre: all 6 separate three-model cards resolve to ready Warbikers selections. The model split and each named Boss Nob loadout are retained.
- Blitza-Bomba: 2 separate ready Blitza-bommer selections.

The three blocked selections contain the remaining 3 models:

| ALN selection | Candidate catalogue route | Exact blocker retained |
|---|---|---|
| [Legends] Boss de Guerre sur Békane (2) | No unique selectable top-level entry in pinned Orks revision 10602 | Each card returns `unit_not_found`. The `[Legends]` prefix is not stripped and neither card is routed to a standard Warbiker or Warboss entry. |
| Krabouilleur | Stompa, via a roster-fingerprint-conditional candidate route | The ALN Unit profile has Invulnerable Save **5++**, while the pinned Stompa Unit profile has **6+**. The exact model is identified as a candidate, but model resolution remains blocked. Five equipment rows also remain unmatched: `Gros fling'` (count 5), `Kanon d'la mort et Super Rokettes`, `Karbonizeur`, `Super gatling` and `Méga-kikoup'`. |

The Krabouilleur route is deliberately narrow. It activates only for the complete fingerprint `Orks : 21 novembre 2026 [2000 points]` with **14 selections / 26 models**. The model alias and `requireInvulnerableSaveParity` setting are both inside that same conditional configuration. The route therefore records the Stompa candidate without creating a global Krabouilleur alias or weakening save parity for another list.

The audit confirms the exact source and catalogue profiles for the Stompa conflict:

- ALN: M10 / T14 / Sv 2+ / W30 / LD6+ / OC12 / InvSv 5++.
- Pinned Stompa: M10 / T14 / Sv 2+ / W30 / LD6+ / OC12 / InSv 6+.

The mismatch is preserved as an `unresolved_models` issue. No weapon alias is added for the five unresolved Krabouilleur choices, and the card is not allowed into the ready subset.

## Export and validation boundary

- Complete 14-selection roster export: **rejected**, because the two Legends cards and Krabouilleur remain blocked.
- Diagnostic partial ROSZ: generated from exactly the **11 ready selections**. The integration test reopens the archive and checks the 11-selection count, the single Orks force, pinned catalogue ID/revision, and absence of cost and point-total data.
- The ALN 2,000-point footer is retained as source metadata only; no unit or roster costs are serialized.
- Manual YellowScribe and Tabletop Simulator import: **not performed**. Final downstream acceptance remains deferred until faction coverage is complete.

Validation on PR #44 code/test commit `c083f3cf2e820753ca510718a50930fcc663026d`:

- Converter suite: **579/579 passed, 0 failed, 0 skipped**, workflow [#53136684435](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53136684435).
- Independent faction catalogue audit: succeeded, workflow [#53136684438](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53136684438).

PR [#44](https://github.com/sanpoku/aln-yellowscribe-converter/pull/44) remains a draft stacked after PR #43. This is the **seventeenth pure public Orks source** in the coverage series; it does not mark the Orks faction complete.
