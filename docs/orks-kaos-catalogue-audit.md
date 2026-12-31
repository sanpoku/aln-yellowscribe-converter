# Orks: Kaos fifth roster catalogue audit

## Source and method

- Public ALN source: [The new waaagh!v11 by Kaos](https://40k.armylistnetwork.com/liste-2073152-the_new_waaagh_v11.html)
- Archived source fixture: `tests/fixtures/aln-orks-kaos-2073152-v11.html`
- Source URL, author and CC BY-NC-SA 3.0 attribution: `tests/fixtures/ALN-SOURCES.md`
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, revision 10602.
- Parser coverage: `tests/orks-kaos-fifth-parser.integration.test.js`
- Resolver coverage: `tests/orks-kaos-fifth-resolver.integration.test.js`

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

Both changes were merged into the feature branch, not `main`.

## Resolver outcome

**9 of 15 selections ready; 6 remain blocked.** This is a fixture-specific result, not a claim that the Orks faction is complete.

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
| Boss de Guerre | Warboss | 0 | `Kombi-karbo` has no matching catalogue equipment option; an enhancement note is also preserved |
| Gros Mek | Big Mek | 0 | `Méga-klateur kustom` profile does not match the pinned Kustom mega-blasta profile |
| Kommandos | Kommandos | 0 | Unmatched Rokkit Launcha; ambiguous model bearer candidates; cross-group Wargear 1 / Wargear 2 choices cannot be distributed safely from the source |
| Méganobz | Meganobz | 0 | `Paire de Diskeuz'` profile differs from catalogue Twin Killsaws |
| Kopters d'la Mort | Deffkoptas | 0 | First three-model card retains the Rokkit Busta profile mismatch and ambiguous Wargear 1 parent |
| Kopters d'la Mort | Deffkoptas | 0 | Second three-model card has the same source/catalogue mismatch and parent ambiguity |

## Resolved: Chokboyz / Stormboyz

The ALN card has five models: four ordinary Chokboyz and one Boss Nob. The unit-level equipment row lists `Kalibr' (4)`; the named Boss Nob .figs block separately lists `Kalibr'` and `Pince énergetik'`.

The unit-scoped assignment sends only the aggregate four Kalibr' entries to the four ordinary Stormboy models. It does not consume, subtract or reassign the Boss Nob's named Kalibr'. The exact source Kalibr' ranged profile matches the catalogue Slugga profile (12", A1, BS5+, S4, AP0, D1, Close-quarters and Lethal Hits non-Monster/Vehicle). The source Kikoup' profile matches the pinned Stormboy Choppas profile. The permanent test asserts the 4+1 model split, the aggregate counts, the separate Boss Nob block, the exact weapon profiles and the resulting ready report.

## Remaining blockers

### Boss de Guerre / Warboss

The source lists `Kombi-karbo` with its two firing profiles. The resolver does not find a matching catalogue equipment option on the candidate Warboss model, so the unit remains blocked. The source enhancement `[Brigade Taktik'] Kommandant Kitu` is separately recorded as an unmatched enhancement; it is not silently selected or invented.

### Gros Mek / Big Mek

The source `Méga-klateur kustom` profile is 24", A3, BS5+, S9, AP-2, D6, Hazardous. The pinned Big Mek Kustom mega-blasta option is 24", A3, BS4+, S9, AP-2, D3, Hazardous. Both the hit characteristic and damage differ. Name similarity is not enough to create an alias; this selection remains blocked.

### Kommandos

The source unit contains nine Kommandos and one named Boss Nob. The Boss Nob .figs block explicitly records `Kalibr'` and `Pince énergetik'`. Unit-level equipment records four Kalibr', two Fling' kustom, one Krameur, one Lance-rokettes, nine Kikoup' and one Bélié.

The resolver reports ambiguous candidates for aggregate Kalibr' and Kikoup', an unmatched Lance-rokettes, and a cross-group allocation warning. The catalogue's Kommando model has mutually exclusive Wargear 1 options (None, Burna, Kustom Shoota, Rokkit Launcha) and Wargear 2 options (Breacha Ram + Slugga or Choppas + Slugga). The ALN source provides aggregate counts but does not state which individual Kommando carries each option; the current allocation cannot be proven as one legal distribution across both groups. The unit therefore remains blocked. Do not select the first candidate or guess which Kommando carries the Breacha Ram, Rokkit or alternate ranged weapon.

### Méganobz

The ALN `Paire de Diskeuz'` profile is A3, WS4+, S10, AP-3, D2, with `Jumelé`. The pinned catalogue Twin Killsaws profile is A3, WS4+, S10, AP-2, D3, with Twin-linked. AP and damage are not equivalent, so no alias is added and the five-model card remains blocked.

### Two Deffkopta cards

Each card has three Deffkoptas with three copies each of Kalibr', Lance-rokettes, Kikoup' and Lames kitourn'. The previously merged PR #25 establishes the exact shared `Kikoup' → Choppas` alias for Deffkoptas; the other common weapon profiles and keywords were also checked. However, the ALN Rokkit Busta profile does not include Lethal Hits, while the pinned Deffkopta catalogue Busta profile does. The two legal Wargear 1 parent bundles differ by Rokkit launcha versus Kustom mega-blasta, so the current evidence does not justify choosing one. Both cards remain blocked. Do not alias Lance-rokettes or select a parent until the Busta discrepancy is resolved by authoritative source/catalogue evidence.

## Export and downstream boundary

The Kaos roster is not eligible for full ROSZ export while six selections are blocked. The Kaos PR adds parser and resolver coverage only; it does not generate a partial ROSZ for this roster. No unit or roster costs are written to ROSZ by the project. Manual YellowScribe import and Tabletop Simulator acceptance remain untested and deferred.

## Status and next actions

Orks remains **In progress**. Five public source rosters are now parser/resolver-tested: Vulkan48 13/15, Cocotier62 1/21, Killmut 13/18, Bilhobbit 12/15 and Kaos 9/15.

1. Revisit Kommandos only if the ALN source or an authoritative catalogue revision provides a model-specific allocation across both Wargear groups.
2. Investigate whether a current authoritative catalogue revision or source update resolves the Gros Mek D6 mega-blasta mismatch and Méganobz Twin Killsaws AP/D mismatch.
3. Preserve both Deffkopta blockers until Rokkit Busta's Lethal Hits discrepancy is reconciled.
4. Continue validating the other Orks source fixtures and update the faction coverage matrix only when supported by tests.
5. Keep manual YellowScribe/TTS acceptance deferred until the end of faction coverage.
