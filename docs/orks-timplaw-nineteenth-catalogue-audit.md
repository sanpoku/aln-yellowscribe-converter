# Timplaw nineteenth Orks source: catalogue audit

## Source and fixture

The public ALN list [Orks : Les Orks by Timplaw](https://40k.armylistnetwork.com/liste-2082121-les_orks.html) was captured on 1 January 2027 into `tests/fixtures/aln-orks-timplaw-2082121-les-orks.html`. The fixture preserves the source page's semantic HTML and card structure, with author, capture date, URL and the ALN CC BY-NC-SA 3.0 notice recorded in its attribution comment and in `tests/fixtures/ALN-SOURCES.md`.

The page heading advertises **2,000 points**, while the actual ALN footer records **1,840 points / 63 models / 14 ALN units**, with **160 points remaining**. The parser preserves **18 distinct physical card rows** as resolver selections. It keeps all three Boyz cards separate, both Warboss-in-Mega-Armour cards separate (one attached Leader card and one independent character), the three Appui cards, and named model equipment on the Boss Nob, Chokboyz Nob and Nob sur Squig Krazeur. The point discrepancy is source metadata only; the resolver does not use points to identify models or allocate equipment, and the diagnostic ROSZ contains no point-cost data.

## Pinned catalogue and resolver outcome

The audit uses the pinned Orks catalogue revision **10602** (`Xenos - Orks`, catalogue ID `a55f-b7b3-6c65-a05f`) and Warhammer 40,000 game-system ID `sys-352e-adc2-7639-d610`.

**17/18 selections are ready, covering 62 models. One selection remains blocked.** The ready selections are Ghazghkull Thraka; both separate Warboss in Mega Armour cards; Big Mek Dakkarig; all three Boyz cards; Bigboss; Trukk; Weirdboy; Stormboyz; Gretchin; Painboy; Meganobz; Squighog Boyz; Wartrakks; and Gunwagon.

The full 18-selection roster is rejected by the export gate because the Deff Dread card remains blocked. A diagnostic partial ROSZ is built only from the **17 approved selections**. The integration test reopens the archive, checks the single Orks force and pinned catalogue identity/revision, compares its selection count with the ready resolver output, and asserts that there are no `<cost>` nodes, `pts` entries or roster point totals. This archive is a diagnostic subset, not the complete ALN army and not a claim of manual YellowScribe or Tabletop Simulator acceptance.

## Squighog Boyz: exact, roster-scoped resolution

The ALN `Boyz sur Squigliers (4)` card contains three ordinary Boyz sur Squigliers and one explicitly named `Nob sur Squig Krazeur`. Its unit-level equipment row requests `Kipik'` and `Gueule de Squig` three times, while the named Nob's separate equipment block specifies `Kalibr'`, `Gros kikoup'` and `Gueule de Squig`.

The new `Boyz sur Squigliers` equipment configuration is conditional on the exact source fingerprint: list title `Orks : Les Orks  [2000 points]`, 18 expanded selections and 63 models. Within that fingerprint only:
- `Kipik'` maps to the selectable `Stikka` option, with its ranged and melee source rows compared against both catalogue Stikka weapon profiles.
- `Gueule de Squig` maps to `Squig's Jaws` and is explicitly assigned to the three `Squighog Boy` models, not the named Nob.
- The named Nob's `Kalibr'` / `Gros kikoup'` / `Gueule de Squig` loadout resolves separately to `Slugga` / `Big Choppa` / `Squig's Jaws`.

The tests compare the numeric source and catalogue profiles, prove the 3+1 model split, and check the equipment quantities on each model group. No general faction-wide alias was added for this source-specific composition.

## Deff Dread: retained profile and option blockers

The source card `Dred eud' la Mort` routes to the catalogue candidate `Deff Dread`, but it is not export-ready.

The source `Karbonizeur` profile has 12-inch range, A3, S5, AP-1 and Damage 1, with Torrent and Blast. The closest named catalogue option, `Skorcha`, has the same range, attacks, strength and damage, but **AP 0 rather than the ALN source's AP-1**. The resolver reports an explicit profile conflict. A profile-similar name is not enough to discard this difference, so no Karbonizeur alias bypasses the mismatch.

The source `Gros fling'` matches the catalogue `Big shoota` ranged profile: 36-inch range, A3, BS5+, S5, AP0, Damage 1, Rapid Fire 2 and Lethal Hits. However, the pinned Deff Dread model exposes `Big shoota` as a selectable option in both `Wargear 1` and `Wargear 2`. The single ALN equipment row does not identify which of those two groups it occupies, and the resolver returns two candidate entry IDs. The test asserts both group occurrences and keeps this source row ambiguous rather than selecting a slot without evidence.

The remaining `Pinces de dread` row resolves to `Dread Klaws`; that partial match does not make the complete loadout valid while the Karbonizeur profile and Big Shoota group remain unresolved.

## Regression coverage and validation

- `tests/orks-timplaw-nineteenth-parser.integration.test.js` covers the source title/footer mismatch, all 18 physical card rows, all 63 models, repeated Boyz cards, the Leader/Appui/Warlord roles, model breakdowns and named-model equipment.
- `tests/orks-timplaw-nineteenth-resolver.integration.test.js` covers all 18 resolver reports, the 17/18 readiness result, the Squighog Boyz exact profile/model assignment, the Deff Dread AP and duplicate-group blockers, the point-free 17-selection diagnostic ROSZ, and full export rejection by unresolved readiness.
- Converter workflow [#53174343142](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53174343142) passed **584/584 tests, 0 failed and 0 skipped** on code/test commit `b71247263be65f478559680633db187a46484753`.
- Independent faction catalogue audit [#53174343143](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53174343143) succeeded on the same commit.

Manual YellowScribe and Tabletop Simulator import validation has not been performed. PR #46 remains an open draft stacked on PR #45; neither this source nor the preceding draft stack has been merged.
