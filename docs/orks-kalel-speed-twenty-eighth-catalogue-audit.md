# Kalel 76110 "Speed": twenty-eighth Orks source audit

## Source and parser evidence

Source: [Kalel 76110, Orks : Speed](https://40k.armylistnetwork.com/liste-2114945-speed.html). The source page identifies Kalel 76110 and shows a modification date of **3 December** without a year. The fixture was captured on **2 January 2027**. The original ALN CC BY-NC-SA 3.0 notice is retained in the HTML snapshot.

The ALN title advertises **2,000 points**, while the live footer records **1,940 points / 92 models / 17 units**, with **60 points remaining**. The parser preserves the 1,940-point footer and emits a warning for the 60-point title/footer discrepancy; it does not replace the footer with the advertised title value.

The source contains **14 physical card rows** and four [2X] markers:
- Fouettard: two one-model selections.
- Gretchins: two twenty-model selections.
- Kopters d'la Mort: two three-model selections.
- Motoch'nill': two one-model selections.

After expanding those repetitions the parser preserves **18 card selections / 92 models**. The source footer reports 17 units; the parser does not silently discard or merge the separately labelled `Meneur : Trike Morkitu` card to force the expanded card count to match the footer. All 18 expanded records retain the Orks faction keyword. The parser regression locks the source title/footer total, 14 physical rows, 18 expanded records, 92 models, all repeated card names, and the separate Trike card.

Fixture: `tests/fixtures/aln-orks-kalel-2114945-speed.html`.

## Catalogue scope and the Squighog mapping

The resolver uses pinned **Xenos - Orks** catalogue root ID `a55f-b7b3-6c65-a05f`, revision **10602**.

The four-model `Boyz sur Squigliers` card contains three Squighog Boy models and one separately named Nob on Smasha Squig. The source gives the three ordinary Squighog Boy models three aggregate `Kipik'`, three `Schlass de grot de selle`, and three `Gueule de Squig` items; the named Nob has a separate `Kalibr'`, `Gros kikoup'`, and `Gueule de Squig` loadout. The two ALN `Kipik'` profiles match the pinned catalogue `Stikka` profiles:
- Ranged: 9" / A1 / BS5+ / S5 / AP-1 / D2, with Assault and Anti-Monster/Vehicle 4+.
- Melee: Melee / A3 / WS3+ / S5 / AP-1 / D2, with Anti-Monster/Vehicle 4+.

A **roster-fingerprinted conditional setting** is therefore added only for title `Orks : Speed [2000 points]`, 18 expanded selections and 92 models. Within that exact source signature, `Kipik' → Stikka` preserves both separate profiles, `Gueule de Squig → Squig's Jaws`, and the three aggregate jaws are assigned to the three `Squighog Boy` models. The named Nob remains separately equipped. The previous Timplaw list's independent fingerprint remains unchanged; no faction-wide Squighog alias is introduced.

The resolver test asserts the exact model distribution:
- Squighog Boy ×3: Stikka ×3, Saddlegit's Shiv ×3, Squig's Jaws ×3.
- Nob on Smasha Squig ×1: Slugga ×1, Big Choppa ×1, Squig's Jaws ×1.

## Resolver result

**15/18 selections ready: 66 of 92 models.**

Ready selections:
- Mozrog Skragbad
- Wazdakka Gutsmek
- Boss de Guerre
- Fouettard ×2
- Mekadakka de gros mek
- Gretchins ×2 (20 models each)
- Boyz sur Squigliers (three Squighog Boyz and one Nob)
- Motards de guerre ×2 (six models each)
- Trike Morkitu, preserved as the source's separate Meneur card
- Motoch'nill' ×2
- Chariot d'guerre

**Three selections remain blocked:**
1. **Boyz (20):** the source's aggregate `Fling'` count of 19 is ambiguous between Boy and Nob. More importantly, the pinned catalogue limits the ordinary Boy selection to 18 models, while this source card requires 19 Boy models plus one Nob. The resolver does not bypass the maximum.
2. **Kopters d'la Mort ×2:** both three-model cards retain an unmatched `Lance-rokettes` entry. `Kalibr'`, `Kikoup'` and `Lames kitourn'` also remain ambiguous between alternative composite catalogue parent choices. No parent bundle is selected without a profile-complete and unambiguous mapping. The existing source-specific Deffkopta launcher mapping for Adi is not broadened to this roster.

All 18 source selections do match a catalogue unit candidate; the three blockers are not missing-root errors. The full 18-selection roster is rejected because three selections remain blocked. A diagnostic partial ROSZ contains **exactly the 15 ready selections / 66 models** and is checked against the pinned Orks root/revision. The test verifies there are no `<cost>` elements, no `name="pts"` field, and no roster-total point attributes. ALN's 1,940-point footer remains source metadata only.

## Automated validation

On code/test commit `42c953fe9b4c02cf34f7f51e6b57b106ef57d5ca`:
- Converter workflow [#53233213595](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53233213595): **602/602 tests passed**, 0 failed.
- Independent faction catalogue audit [#53233213617](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53233213617): succeeded.

PR [#55](https://github.com/sanpoku/aln-yellowscribe-converter/pull/55) remains an open draft stacked after PR #54. No merge was performed. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Next step

Keep the 20-model Boyz card and both Deffkopta cards blocked until the 18-Boy catalogue limit and the source launcher/composite-parent discrepancies can be represented exactly. Continue the public pure-Orks source audit with a distinct twenty-ninth roster; retain the exact source fingerprint on the Squighog mapping.
