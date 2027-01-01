# Babork Alpageur twenty-fourth Orks source: catalogue audit

## Source and provenance

- Public ALN list: [Alpageur V11 by Babork](https://40k.armylistnetwork.com/liste-2022677-alpageur_v11.html).
- Author shown by the page: Babork.
- Page modification date: 24 June (year not displayed).
- Captured: 1 January 2027.
- ALN footer: **2,000 points / 72 models / 18 units**.
- Physical card rows: **18**, all preserved separately.
- Archived source: `tests/fixtures/aln-orks-babork-2022677-alpageur-v11.html`.
- Licence notice: ALN CC BY-NC-SA 3.0; source URL, author and capture metadata are recorded in `tests/fixtures/ALN-SOURCES.md`.

Repeated entries are not collapsed: two Boss Dresseur cards have different enhancements, three Boyz Alpagueurs selections, two Kass'Tanks selections and two Boyz sur Squigliers selections remain separate. The source point total is metadata only and is never written to ROSZ.

## Pinned catalogue

- Root: `Xenos - Orks`.
- Catalogue ID: `a55f-b7b3-6c65-a05f`.
- Catalogue revision: `10602`.
- Fixture inputs: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`.

## Parser verification

The permanent parser regression verifies:

- Exact title, footer total, 18 card rows and 72 models.
- Exact physical card order, including all repeated selections.
- Both Boss Dresseur cards preserve their distinct enhancement labels.
- Three ten-model Boyz Alpagueurs cards each split into nine Boyz Alpagueurs and one Nob Alpagueur.
- Two Kass'Tanks cards (six models each) and two Boyz sur Squigliers cards (four models each) remain independent.
- Mozrog Skragbad's T8 / W8 profile and three named weapons.
- Kariol' Kitu's weapon inventory, three-model Kopters d'la Mort loadout and Chariot d'guerre's seven named weapon profiles.

Parser test: `tests/orks-babork-alpageur-twenty-fourth-parser.integration.test.js`.

## Resolver result

**0 of 18 selections ready; 0 of 72 source models approved.** Fifteen selections have a candidate top-level catalogue root, while three have no unique root.

| ALN selection | Candidate catalogue entry | Result |
|---|---|---|
| Mozrog Skragbad | Mozrog Skragbad | Blocked: T8/W8 source profile differs from T9/W10 catalogue; three weapon choices unmatched |
| Wazdakka Gutsmek | Wazdakka Gutsmek | Blocked: unmatched equipment |
| Boss Dresseur (two cards) | Beastboss | Both blocked: T5 source vs T6 catalogue, unmatched equipment and distinct unresolved enhancements |
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | Blocked: source weapon profile mismatch |
| Mek | Mek | Blocked: two source weapon profile mismatches |
| Zarboy | No unique root | `unit_not_found` |
| Boyz Alpagueurs (three cards) | Beast Snagga Boyz | All three blocked: unresolved Nob Alpagueur model/bearer, unmatched Beast Snagga Boy weapon and failed Models minimum |
| Gretchins (10) | Gretchin | Blocked: Sv7+/OC2 source vs Sv6+/OC1 catalogue, equipment/model-count reconciliation |
| Kass'Tanks (two cards) | Tankbustas | Both blocked: Boss Nob W2 vs W3, unresolved loadout, ambiguous equipment, min-six constraint fails with five models resolved |
| Boyz sur Squigliers (two cards) | Squighog Boyz | Both blocked: source rider T7 vs catalogue T6, unresolved Nob model/equipment and unmatched weapon choices |
| Kariol' Kitu | No unique root | `unit_not_found` |
| Kopters d'la Mort (3) | Deffkoptas | Blocked: two weapon profile mismatches, ambiguous Kalibr' choice |
| Chariot d'guerre | No unique root | `unit_not_found` |

### Detailed blockers

**Mozrog Skragbad.** The ALN model profile is M10 / T8 / Sv3+ / W8 / 4++, while the catalogue profile is M10" / T9 / Sv3+ / W10 / 4+. Three named model weapon options do not match catalogue choices, and the resolved catalogue model count does not reconcile with the ALN model total. The unit stays blocked.

**Wazdakka Gutsmek.** A named ALN equipment option has no matching catalogue choice. No similar weapon is substituted.

**Boss Dresseur (two distinct cards).** Each ALN profile is M6 / T5 / Sv4+ / W6 / 5++, compared with catalogue M6" / T6 / Sv4+ / W6 / 5+. Each card includes a distinct enhancement, neither of which resolves to a catalogue enhancement option. Three named equipment choices remain unmatched and the model count does not reconcile. The two physical cards remain separately blocked.

**Gros Mek avec Kanon Shokk.** The candidate root is Big Mek with Shokk Attack Gun, but the ALN weapon profile differs from the named catalogue weapon option.

**Mek.** Both ALN weapon profiles conflict with the corresponding named catalogue options. No profile alias is added without a verified equivalent profile.

**Zarboy, Kariol' Kitu and Chariot d'guerre.** Each returns `unit_not_found`; the resolver does not find a unique top-level entry in the pinned Orks root. No lookalike character, monster or vehicle is chosen.

**Boyz Alpagueurs (three cards).** Each contains nine ordinary Beast Snagga Boyz and a named Nob Alpagueur. The Nob Alpagueur has no unique catalogue model match, so its equipment cannot be assigned to a unique model. The ordinary Beast Snagga Boy weapon remains unmatched. Only nine models resolve for the catalogue Models group, whose minimum is ten. All three repeated cards remain blocked independently.

**Gretchins (10).** The ALN source model is Sv7+ / OC2; the catalogue model is Sv6+ / OC1. Equipment choices and total model-count reconciliation are also unresolved.

**Kass'Tanks (two cards).** The Boss Nob source profile has W2, compared with W3 in the catalogue. The named Boss Nob equipment cannot be tied to a unique catalogue model, the Tankbusta weapon option is unmatched, and an `Arme de corps à corps` row remains ambiguous. The resolver can assign five models only, so the catalogue group minimum of six fails on each card.

**Boyz sur Squigliers (two cards).** The ALN Boyz sur Squigliers and Nob sur Squig Krazeur rider profiles use T7, while the corresponding catalogue model profiles use T6. The Nob equipment is unresolved and several named weapon choices remain unmatched. Neither card reaches a unique legal catalogue composition.

**Kopters d'la Mort (3).** The three Deffkopta models are identified, but two ALN weapon profiles conflict with the named catalogue options, and the Kalibr' choice is undefined/ambiguous.

## ROSZ export gate

- Candidate root matches: **15 / 18**.
- Ready selections: **0 / 18**.
- Approved models: **0 / 72**.
- Complete roster export: **rejected**.
- Diagnostic partial ROSZ: **not generated**, because no selection is approved.
- No ALN point or cost values are serialized.

Resolver test: `tests/orks-babork-alpageur-twenty-fourth-resolver.integration.test.js`. It asserts 15 matched-but-blocked reports, three exact `unit_not_found` selections (Zarboy, Kariol' Kitu and Chariot d'guerre), no ready reports and an empty `resolvedUnits` array.

## CI validation

Validated code/test commit: `cb7129170ebc0081be99557ba9b5aa5be2ffaa4f`.

- Converter workflow [#53206673550](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53206673550): **594/594 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53206673448](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53206673448): **success**.

This is a fixture-specific audit. It does not mark the Orks faction complete and does not establish manual YellowScribe or Tabletop Simulator acceptance.
