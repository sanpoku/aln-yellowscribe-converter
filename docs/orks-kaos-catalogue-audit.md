# Orks: Kaos fifth roster catalogue audit

## Source and method

- Public ALN source: [The new waaagh!v11 by Kaos](https://40k.armylistnetwork.com/liste-2073152-the_new_waaagh_v11.html)
- Archived source fixture: `tests/fixtures/aln-orks-kaos-2073152-v11.html`
- Source URL, author and CC BY-NC-SA 3.0 attribution: `tests/fixtures/ALN-SOURCES.md`
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, revision 10602.
- Parser coverage: `tests/orks-kaos-fifth-parser.integration.test.js`
- Resolver coverage: `tests/orks-kaos-fifth-resolver.integration.test.js` and `tests/orks-kaos-kommandos.integration.test.js`

The page heading advertises 2,000 points; the actual source footer is **1,990 points / 73 models / 12 army unit rows**. The parser expands the two Deffkopta cards into separate selections and retains the attached leaders, yielding **15 expanded selections** for resolver reporting. Points are source metadata only; they do not influence resolution and must never be serialized into ROSZ costs.

## CI evidence

### Parser fixture, PR #26

- Converter tests: workflow #52877525891, **524 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52877525951 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `ed06e287802f2d8b307250fb1e1b6f55a08b8703`.

### Chokboyz exact model assignment, PR #27

- Unit-scoped rule: aggregate unit-level `Kalibr' (4)` → catalogue model `Stormboy`, only within `Chokboyz`.
- The source card contains four ordinary Chokboyz with the Stormboy profile and one named Boss Nob. The .figs block explicitly retains the Boss Nob's separate `Kalibr'` and `Pince énergetik'` equipment.
- The four aggregate Kalibr' entries match the four ordinary Stormboy models; the Boss Nob's Kalibr' remains in the named model loadout and is resolved separately with its Nob equipment.
- Source Kalibr' matches the pinned catalogue Slugga profile; source Kikoup' matches the Stormboy Choppas profile.
- Converter tests: workflow #52879207358, **528 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52879207367 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `eb73064397025861405b68944f3b32415ba6c447`.

### Kommandos exact weapon mapping, PR #28

- Added Kommandos-scoped aliases: `Kalibr' → Slugga`, `Kikoup' → Choppas`, `Fling' kustom → Kustom Shoota`, `Krameur → Burna`, `Lance-rokettes → Rokkit Launcha`, and `Bélié → Breacha Ram`.
- Both source Rokkit modes are associated with their respective catalogue profiles: `Kiklat’ → Blasta` and `Kikass → Busta`.
- Explicit unit-equipment assignments route the aggregate rows to the Kommando model group. The separately named Boss Nob's `.figs` equipment remains on the Nob record.
- Direct model-level matching confirms that the Rokkit Launcha option is a valid candidate when considered independently. The whole Kommandos loadout remains blocked because the aggregate equipment cannot be represented as a proven legal set across the catalogue's Wargear 1 and Wargear 2 groups. In particular, nine `Kikoup'` plus one `Bélié` is ten Wargear 2 choices for nine ordinary Kommandos. The source does not establish a safe cross-group bearer allocation.
- Converter tests: workflow #52883445264, **530 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52883445198 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `aefa4141ba5cbce0e8e560cfcd5e0bcb23919435`.

### Kommandos keyword equivalence regression, PR #29

- Added keyword-pair assertions in `tests/orks-kaos-kommandos.integration.test.js`, in addition to the existing range, attacks, hit skill, strength, AP and damage comparisons.
- `Kalibr' / Slugga`: Close-quarters and Lethal Hits (non-Monster/Vehicle).
- `Fling' kustom / Kustom Shoota`: Rapid Fire 2 and Lethal Hits (non-Monster/Vehicle).
- `Krameur / Burna`: Blast 1 and Torrent.
- `Lance-rokettes - Kiklat’ / Rokkit Launcha - Blasta`: Blast 2.
- The unkeyed Kikoup'/Choppas, Bélié/Breacha Ram and Kikass/Busta profiles are asserted to have no extra keywords.
- The whole Kommandos card remains blocked for the documented Wargear-group count and cross-group allocation reasons. This regression does not change alias scope or export readiness.
- Converter tests: workflow #52884293920, **530 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52884293927 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `76881bf7bc4cc204e58bfe99842ae0f9c8338dbe`.

PRs #26 through #28 were merged into the feature branch, not `main`.

## Resolver outcome

**10 of 15 selections ready; 5 remain blocked.** This is a fixture-specific result, not a claim that the Orks faction is complete.

| ALN selection | Catalogue candidate | Ready | Observed outcome |
|---|---|---:|---|
| Ghazghkull Thraka | Ghazghkull Thraka | 1 | Exact |
| Boss Snikrot | Boss Snikrot | 1 | Exact |
| Wazdakka Gutsmek | Wazdakka Gutsmek | 1 | Exact |
| Boyz (20) | Boyz | 1 | Exact 18 Boy + 2 Nob composition |
| Kamion | Trukk | 1 | Exact on this source card |
| Chokboyz | Stormboyz | 1 | Four aggregate Kalibr' weapons assigned to four Stormboy models; named Boss Nob remains separate |
| Frimeurs | Flash Gitz | 1 | Exact |
| Gretchins | Gretchin | 1 | Exact |
| Boss de Guerre en Méga-armure | Warboss in Mega Armour | 1 | Ready; unmatched enhancement is preserved as a note |
| Boss de Guerre | Warboss | 1 | Both `Kombi-karbo` firing profiles match the catalogue `Kombi-skorcha` modes; the separate unmatched enhancement is preserved as a note |
| Gros Mek | Big Mek | 0 | `Méga-klateur kustom` profile does not match the pinned Kustom mega-blasta profile |
| Kommandos | Kommandos | 0 | Six source weapon labels now have scoped profile-backed aliases and aggregate rows route to Kommando models; the full card remains blocked by Wargear group constraints, ten Wargear 2 choices for nine models and unresolved cross-group bearer allocation |
| Méganobz | Meganobz | 0 | `Paire de Diskeuz'` profile differs from catalogue Twin Killsaws |
| Kopters d'la Mort | Deffkoptas | 0 | First three-model card retains the Rokkit Busta profile mismatch and ambiguous Wargear 1 parent |
| Kopters d'la Mort | Deffkoptas | 0 | Second three-model card has the same source/catalogue mismatch and parent ambiguity |

## Resolved: Chokboyz / Stormboyz

The ALN card has five models: four ordinary Chokboyz and one Boss Nob. The unit-level equipment row lists `Kalibr' (4)`; the named Boss Nob .figs block separately lists `Kalibr'` and `Pince énergetik'`.

The unit-scoped assignment sends only the aggregate four Kalibr' entries to the four ordinary Stormboy models. It does not consume, subtract or reassign the Boss Nob's named Kalibr'. The exact source Kalibr' ranged profile matches the catalogue Slugga profile (12", A1, BS5+, S4, AP0, D1, Close-quarters and Lethal Hits non-Monster/Vehicle). The source Kikoup' profile matches the pinned Stormboy Choppas profile. The permanent test asserts the 4+1 model split, the aggregate counts, the separate Boss Nob block, the exact weapon profiles and the resulting ready report.

## Resolved: Boss de Guerre / Warboss

A follow-up profile audit on the Zinzi eighth-roster branch confirmed that the French `Kombi-karbo` modes match `Kombi-skorcha` exactly, including their two firing profiles. The unit-scoped alias is therefore applied to the Kaos Warboss as well. This moves the Kaos roster from **9/15 to 10/15 ready**, with five cards still blocked.

The enhancement `[Brigade Taktik'] Kommandant Kitu` remains unsupported and is preserved as a note. It is not a catalogue selection and does not change the exact weapon mapping.

## Remaining blockers

### Boss de Guerre / Warboss (resolved by exact profile match)

The source lists `Kombi-karbo` with two firing profiles: the Fling' mode (A2 / BS5+ / S4 / AP0 / D1, Rapid Fire 1 and Lethal Hits) and the Karbonizeur mode (A3 / Torrent / S5 / AP0 / D1, Blast 1). Both match the catalogue `Kombi-skorcha` Shoota and Skorcha profiles. The card is therefore ready after the profile-checked alias is applied.

The source enhancement `[Brigade Taktik'] Kommandant Kitu` is still not a catalogue selection. It is explicitly preserved as a note, rather than silently selected, dropped or invented. The Kaos integration test verifies the ready equipment report and the preserved note.

### Gros Mek / Big Mek

The source `Méga-klateur kustom` profile is 24", A3, BS5+, S9, AP-2, D6, Hazardous. The pinned Big Mek Kustom mega-blasta option is 24", A3, BS4+, S9, AP-2, D3, Hazardous. Both the hit characteristic and damage differ. Name similarity is not enough to create an alias; this selection remains blocked.

### Kommandos

The source unit contains nine Kommandos and one named Boss Nob. The Boss Nob .figs block explicitly records `Kalibr'` and `Pince énergetik'`. Unit-level equipment records four Kalibr', two Fling' kustom, one Krameur, one Lance-rokettes, nine Kikoup' and one Bélié.

PR #28 added scoped aliases for all six source equipment labels and tests the source weapon statlines against the pinned catalogue options. The Rokkit Launcha modes are matched separately as Blasta and Busta. Explicit unit-equipment assignments route those aggregate rows to the nine Kommando models, while the named Boss Nob's `.figs` block remains separately attached to the Nob. The `Kikoup'` label now resolves to Choppas; the remaining Kalibr' selection retains two possible Slugga parent paths.

The full card remains blocked. The source lists nine `Kikoup'` plus one `Bélié` for nine ordinary Kommando models, which is ten Wargear 2 choices where the catalogue group allows one per model. The source also combines multiple Wargear 1 and Wargear 2 choices without a model-by-model bearer pairing. Direct matching shows that the Rokkit Launcha profile can be matched to the Kommando model option in isolation, but that does not make the entire aggregate loadout legal. The resolver therefore keeps the card blocked rather than dropping a weapon, exceeding a catalogue constraint or inventing a cross-group assignment.

The normalized-key collision regression now also confirms that the raw ALN `Lance-rokettes - Kikass` profile is not overwritten by an unrelated faction-wide alias. Kaos's Kommandos report no longer has a false unmatched-equipment issue for `Lance-rokettes`; the card nevertheless remains blocked by the same ten Wargear 2 choices for nine ordinary models and the unresolved cross-group bearer pairing. The overall Kaos result remains **10/15 ready**.

### Méganobz

The ALN `Paire de Diskeuz'` profile is A3, WS4+, S10, AP-3, D2, with `Jumelé`. The pinned catalogue Twin Killsaws profile is A3, WS4+, S10, AP-2, D3, with Twin-linked. AP and damage are not equivalent, so no alias is added and the five-model card remains blocked.

### Two Deffkopta cards

Each card has three Deffkoptas with three copies each of Kalibr', Lance-rokettes, Kikoup' and Lames kitourn'. The previously merged PR #25 establishes the exact shared `Kikoup' → Choppas` alias for Deffkoptas; the other common weapon profiles and keywords were also checked. However, the ALN Rokkit Busta profile does not include Lethal Hits, while the pinned Deffkopta catalogue Busta profile does. The two legal Wargear 1 parent bundles differ by Rokkit launcha versus Kustom mega-blasta, so the current evidence does not justify choosing one. Both cards remain blocked. Do not alias Lance-rokettes or select a parent until the Busta discrepancy is resolved by authoritative source/catalogue evidence.

## Export and downstream boundary

The Kaos roster is not eligible for full ROSZ export while five selections are blocked. The Kaos PR adds parser and resolver coverage only; it does not generate a partial ROSZ for this roster. No unit or roster costs are written to ROSZ by the project. Manual YellowScribe import and Tabletop Simulator acceptance remain untested and deferred.

## Status and next actions

Orks remains **In progress**. Eight public source rosters are now parser/resolver-tested: Vulkan48 13/15, Cocotier62 1/21, Killmut 13/18, Bilhobbit 12/15, Kaos 10/15, Gabou51 0/19, AVOIR 0/18 and Zinzi 13/17.

1. Revisit Kommandos only if an ALN correction or authoritative roster details reconcile the ten Wargear 2 source choices with nine ordinary Kommandos and establish a legal Wargear 1/Wargear 2 assignment.
2. Investigate whether a current authoritative catalogue revision or source update resolves the Gros Mek D6 mega-blasta mismatch and Méganobz Twin Killsaws AP/D mismatch.
3. Preserve both Deffkopta blockers until Rokkit Busta's Lethal Hits discrepancy is reconciled.
4. Continue validating the other Orks source fixtures and update the faction coverage matrix only when supported by tests.
5. Keep manual YellowScribe/TTS acceptance deferred until the end of faction coverage.


## Cross-roster follow-up: Kombi-karbo exact profile mapping

The eighth-source audit verifies both Kombi-karbo firing modes against the pinned Kombi-skorcha profiles. This same unit-scoped, profile-checked alias resolves the Kaos Boss de Guerre, moving Kaos from **9/15 to 10/15**. The unsupported `[Brigade Taktik'] Kommandant Kitu` enhancement remains preserved as a note and is not fabricated as a selection.

The stacked Orks branch was revalidated after the follow-up with converter workflow [#52949849607](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52949849607) (**544 passed, 0 failed, 0 skipped**) and independent faction catalogue audit [#52949849650](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52949849650), both successful on code/test commit `6e0b6ed87aecf84764e454206ee292a7c0990ab8`.


Follow-up CI on PR #45 includes the Kaos cross-roster regression: converter workflow [#53143646535](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646535) passed **582/582 tests**, and independent faction catalogue audit [#53143646531](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646531) succeeded on commit `7632cbe6801e7c88cc0b5c7fdfab4f6847dd2332`.
