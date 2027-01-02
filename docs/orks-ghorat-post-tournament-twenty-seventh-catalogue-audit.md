# Ghorat Equipe 2026 POST TOURNOI: twenty-seventh Orks source audit

## Source and parser evidence

Source: [Ghorat, Orks : Equipe 2026 POST TOURNOI](https://40k.armylistnetwork.com/liste-2109583-equipe_2026_post_tournoi.html). The source page identifies Ghorat as author and displays a modification date of **17 November** without a year. The fixture was captured on **2 January 2027**. The original page's ALN CC BY-NC-SA 3.0 notice is retained in the HTML snapshot.

The ALN title advertises **2,000 points**, but the live footer records **2,005 points / 87 models / 16 army units**. The parser preserves the footer value and emits a warning for the five-point title/footer discrepancy; it does not replace one with the other.

The page has **11 physical card rows**. Three repetition markers expand into separate selections:
- `[3X]` Boyz Alpagueurs: three ten-model selections.
- `[2X]` Chokboyz: two five-model selections.
- `[3X]` Gretchins: three ten-model selections.

The parser therefore preserves **16 selections / 87 models**, all with the Orks faction keyword. It also retains the Warlord marker on Ghazghkull and both separate Méganobz sizes (five and six models). The permanent parser test checks the physical row count, expanded order, model totals, faction tags, the title/footer discrepancy, and both separate Mozrog Etripeur source weapon profiles.

Fixture: `tests/fixtures/aln-orks-ghorat-2109583-equipe-2026-post-tournoi.html`.

## Catalogue scope and the Mozrog profile resolution

The resolver uses the pinned **Xenos - Orks** catalogue root, ID `a55f-b7b3-6c65-a05f`, revision **10602**.

Mozrog Skragbad initially matched the named catalogue unit, but ALN's `Étripeur` inventory item had no explicit equipment alias. The source lists two separate melee profiles:
- `Etripeur - Standard`: A6 / WS2+ / S9 / AP-2 / D2, with `Abattage 1`.
- `Étripeur - Chasseur`: A6 / WS2+ / S12 / AP-2 / D6+1, usable against MONSTER/VEHICLE and with Lethal Hits.

The pinned catalogue's `Gutrippa` option has corresponding `Standard` and `Hunter` profiles with the same numerical characteristics. Their translated keywords align with the ALN source labels (`Abattage 1` / `Cleave 1`; `Touches Fatales` / `Lethal Hits`; and the Monster/Vehicle hunter restrictions). The new configuration scopes `Étripeur → Gutrippa` and its two profile rows to **Mozrog Skragbad only**. It is not a faction-wide equipment alias. The permanent integration test verifies that both ALN profiles parse separately and that exactly one Gutrippa choice is selected.

## Resolver result

<badge color="success">15/16 selections ready</badge>

**Ready: 15 selections / 86 models**
- Ghazghkull Thraka
- Mozrog Skragbad
- Nazdreg
- Boss de Guerre en Méga-armure
- Boss Dresseur sur Squigosaure
- Boyz Alpagueurs: three ten-model selections
- Chokboyz: two five-model selections
- Gretchins: three ten-model selections
- Méganobz: one five-model and one six-model selection

**Blocked: 1 selection / 1 model**
- Kariol' Kichass' → Kill Rig: the source's `Kanon kipik'` remains explicitly blocked. The ALN card also lists the separate `Charge de Squig-pilon` ability, while the pinned `Stikka Kannon` weapon profile does not encode the source-guarded conditional charge/Overwatch behaviour. The resolver does not infer equivalence merely because the numerical weapon line and anti-MONSTER/VEHICLE keywords appear similar.

The full 16-selection roster is rejected because one selection is blocked. A diagnostic partial ROSZ is generated from **exactly the 15 ready selections / 86 models** and is checked against the pinned Orks catalogue root and revision. The test verifies that the archive has no `<cost>` elements, no `name="pts"` field, and no roster-total point attributes. ALN's 2,005-point footer remains source metadata only.

## Automated validation

On code/test commit `2e625352b686e5e805fcfd7f9c5c03616b297980`:
- Converter workflow [#53232008854](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53232008854): **600/600 tests passed**, 0 failed.
- Independent faction catalogue audit [#53232008841](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53232008841): succeeded.

PR [#54](https://github.com/sanpoku/aln-yellowscribe-converter/pull/54) remains an open draft stacked after PR #53. No merge was performed. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Next step

Keep Kariol' Kichass' blocked until the source ability and conditional weapon behaviour can be represented exactly by the pinned catalogue or a verified catalogue revision. Continue the public pure-Orks source audit with a distinct twenty-eighth roster; do not broaden Mozrog's equipment alias beyond its unit scope.
