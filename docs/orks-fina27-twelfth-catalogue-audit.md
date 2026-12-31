# Orks twelfth public roster: Fina27 Goffs

## Source and pinned catalogue

- Public ALN list: [Orks "Goffs" by Fina27](https://40k.armylistnetwork.com/liste-2125649-orks_quot_goffsquot.html)
- Source author: Fina27.
- Capture date: 31 December 2026. At capture, ALN displayed the list as modified **17 hours earlier**.
- Page heading: **2,000 points**. Actual ALN footer: **1,985 points / 75 models / 13 unit rows**.
- Parser result: **16 separate card records / 75 models**.
- Archived source: `tests/fixtures/aln-orks-fina27-2125649-goffs-v11.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

The three ALN `[2X]` markers are preserved and expanded: Mekadakka de gros mek, Meneur : Boss de Guerre, and Buggys de guerre. The attached-leader marker order is significant: the Boss de Guerre heading is `Meneur : [2X] Boss de Guerre`. The parser now recognizes the role prefix before the copy marker, then emits two separate Boss de Guerre card records while preserving `roleLabel: Meneur` and `isLeader: true`. The expansion preserves the 75-model footer rather than inventing additional models.

The source totals and unit point values are metadata only. They are never used as catalogue costs or written into ROSZ.

## Resolver outcome

**7 of 16 cards are ready; 9 remain blocked. All 16 cards route to a catalogue candidate, but readiness still requires exact source profile and selectable equipment proof.**

The seven ready cards are:

| ALN card | Catalogue route | Verified equipment / result |
|---|---|---|
| Nazdreg | Nazdreg | Exact model and loadout; ready. |
| Mekadakka de gros mek (copy 1) | Big Mek Dakkarig | Canon Blitz / Blitzkannon, Lanceur Multi-klateur / Multi-busta Launcha and Pieds kikraz’ / Stompy Feet; ready. |
| Mekadakka de gros mek (copy 2) | Big Mek Dakkarig | Same exact source/candidate loadout; kept as a separate card; ready. |
| Boss de Guerre (copy 1) | Warboss | Kombi-rokette and Pince énergetik' map to the selectable Kombi-rokkit and Power klaw options; both weapon modes match; ready. |
| Boss de Guerre (copy 2) | Warboss | Same exact source/candidate loadout; kept as a separate attached-leader card; ready. |
| Médiko | Painboy | Exact unit route and selectable loadout; ready. |
| Boit'kitu (3) | Killa Kans | Three Kan Blasta firing profiles and three Kan klaw selections; ready. |

The nine remaining blocked cards are:

| ALN card | Catalogue route | Verified blocker |
|---|---|---|
| Boyz (20), first card | Boyz | Multiple aggregate rows remain without a safe model-bearer assignment: Kalibr' (18), Krameur, Kikoup' (18) and Boss Nob Fling' kustom; Pince énergetik' has three possible catalogue parents. |
| Boyz (20), second card | Boyz | Same source loadout pattern and the same three-parent Pince énergetik' ambiguity; the card does not inherit readiness from a separate squad. |
| Boyz (10) | Boyz | Kalibr' (9) and Boss Nob Fling' kustom remain unselectable from the source evidence; Pince énergetik' retains the same three-parent ambiguity. |
| Kamion | Trukk | Lance-rokettes, Bélié pointu and Pince katrap' have no matching selectable catalogue options in this source loadout. |
| Kass'Tanks (6) | Tankbustas | Boss Nob's Pistolet à rokettes and Kikoup' do not resolve to selectable model equipment; Rokette Pulsor has no matching model equipment option. |
| Kopters d'la Mort (6) | Deffkoptas | Lance-rokettes has no matching selectable option; Kustom mega-blasta has two candidate parents, and its explicit child quantity conflicts with a required sibling in the selected composite parent. |
| Buggys de guerre (copy 1) | Warbuggies | Spécial du mek and Kanon à Rivets have no matching selectable equipment options. |
| Buggys de guerre (copy 2) | Warbuggies | Same two source equipment rows remain unresolved; the duplicated card is audited separately. |
| Dred eud' la Mort | Deff Dread | Lance-rokettes and Méga-klateur kustom each have two possible catalogue parents. The source does not prove which parent bundle is intended. |

The resolver keeps every unresolved aggregate, model assignment and parent ambiguity blocked. The repeated Boyz and Buggys cards are not merged or deduplicated.

## Profile-verified Boss de Guerre Kombi-rokkit alias

The two Boss de Guerre cards originally failed because the French equipment label `Kombi-rokette` did not have an explicit scoped catalogue route. The new mapping is limited to the exact `Boss de Guerre` unit and includes a source-profile allow-list:

- `Kombi-rokette` → `Kombi-rokkit`.
- `Kombi-rokette - Rokette Kikass` is compared with the catalogue's `Kombi-rokkit - Busta Rokkit`: **24" / A1 / BS5+ / S10 / AP-2 / D3** on both sides.
- `Kombi-rokette - Fling'` is compared with `Kombi-rokkit - Shoota`: **18" / A2 / BS5+ / S4 / AP0 / D1** on both sides, with the corresponding Rapid Fire 1 and Lethal Hits keywords.

The scoped alias sets `reportEquipmentProfileMismatches: true`; it is not a global spelling substitution. The permanent negative test changes the source Fling' mode from Strength 4 to Strength 5 and verifies that both Boss de Guerre cards become blocked with resolver issues rather than inheriting the good profile match.

The companion `Pince énergetik'` resolves to the Warboss's selectable Power klaw option. The two attached leaders are therefore exportable only after both source weapon modes and the melee option have been accounted for.

## Exact blockers retained

- **Boyz:** the three source rows remain separate, with two 20-model cards and one 10-model card. Named Boss Nob equipment remains attached to the named model in the parser output. The converter does not redistribute the squad's aggregate quantities or choose arbitrarily among three Pince énergetik' parents.
- **Kamion:** no Trukk alias is used to suppress missing selectable options for Lance-rokettes, Bélié pointu or Pince katrap'.
- **Kass'Tanks:** the five Tankbustas and one Boss Nob remain a six-model mixed composition. Boss Nob equipment stays in the source-named model block; Rokette Pulsor is not reattached to an ordinary Tankbusta.
- **Kopters:** the source's Kustom mega-blasta count is not forced into one of two composite parents when that selection conflicts with a required sibling.
- **Buggys:** both copies remain separate; no approximate Warbuggy weapon option is substituted for Spécial du mek or Kanon à Rivets.
- **Deff Dread:** neither Lance-rokettes nor Méga-klateur kustom is assigned to one of two possible parent paths without source evidence.

## Point-free ROSZ validation

The complete 16-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because nine source cards remain blocked. A diagnostic partial ROSZ is generated from **only the seven verified selections**. The integration test reopens the ZIP, checks the single ROS file, confirms Orks catalogue ID `a55f-b7b3-6c65-a05f` and revision `10602`, and verifies that no `cost` nodes, `pts` entries or roster point-total fields are written.

This is not a full-army export and not a manual YellowScribe or Tabletop Simulator acceptance. Manual downstream checks remain deferred until faction coverage is complete.

## Permanent regression coverage

- `tests/orks-fina27-twelfth-parser.integration.test.js` locks the actual 1,985-point footer, 13 source unit rows expanding to 16 card records, 75 models, all three `[2X]` expansions, the attached-leader prefix ordering, the two distinct Boss de Guerre records, and the named Boyz / Kass'Tanks model equipment blocks.
- `tests/orks-fina27-twelfth-resolver.integration.test.js` locks the 7/16 readiness result, all nine blocker classes, the exact Kombi-rokkit source/catalogue weapon-profile comparison, a negative profile near-match, complete-export rejection and point-free partial ROSZ round-trip.

## Validation

- Converter suite: [workflow #52977074527](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52977074527), **561 passed / 0 failed / 0 skipped**.
- Independent faction catalogue audit: [workflow #52977074523](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52977074523), **success**.
- Both workflows passed on code/test commit `b45f6cd7bbc4e0b82e1337ec51354f62af257470`.
- PR [#39](https://github.com/sanpoku/aln-yellowscribe-converter/pull/39) is an open draft stacked on PR #38's `codex/orks-petouman-eleventh-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37 → PR #38 → PR #39**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This twelfth public source improves the ALN parser's copy-marker handling and adds two newly verified Boss de Guerre selections, but nine source cards remain blocked and faction coverage is not complete.
