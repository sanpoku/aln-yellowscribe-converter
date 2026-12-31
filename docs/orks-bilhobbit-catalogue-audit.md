# Orks: Bilhobbit fourth roster catalogue audit

## Source and method

- Public ALN source: [Orcs V11 2000 by Bilhobbit](https://40k.armylistnetwork.com/liste-2098824-orcs_v11_2000.html)
- Archived source fixture: `tests/fixtures/aln-orks-bilhobbit-v11.html`
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, revision 10602, with `Warhammer 40,000.gst`.
- Permanent resolver and export coverage: `tests/orks-bilhobbit-catalogue.integration.test.js`.
- Frimeurs profile proof: `tests/orks-bilhobbit-frimeurs.integration.test.js`.
- Motards profile and model-allocation proof: `tests/orks-bilhobbit-motards.integration.test.js`.
- Boyz weapon/profile and legal Nob parent proof: `tests/orks-bilhobbit-boyz.integration.test.js`.
- Deffkopta profile comparisons and retained Rokkit blocker: `tests/orks-bilhobbit-deffkopta.integration.test.js`.
- Source footer: 1,990 points, 94 models, 15 expanded selections. Points are source metadata only and are not written to ROSZ exports.

The archived fixture preserves the source's actual footer rather than trusting its advertised 2,000-point title. Repeated ALN rows remain separate selections after expansion: two 11-model Boyz cards, two 20-model Boyz cards, two Frimeurs cards and three Motards de guerre cards.

## CI evidence

### Frimeurs correction, PR #21

- Scoped alias: `Frimeurs: Fling' de luxe → Snazzgun`.
- The three ALN profiles match the pinned catalogue's Snazzgun Cutta, Dakka and Kill Shot modes, including numeric characteristics and relevant weapon keywords.
- Converter tests: workflow #52863050628, **514 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52863050603 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `7b98288850556df1ff87cad18b707650012a1d83`.

### Permanent Bilhobbit coverage, PR #22

- Converter tests: workflow #52868137947, **517 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52868137949 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `bdf0446c7aeb86b1a3240fb1efd7c735b06d89a0`.
- PR #20, the temporary console-snapshot diagnostic, was closed as superseded and was not merged.

### Motards / Warbiker allocation, PR #23

- Unit-scoped alias: `Double Dakkafling’ → Dual Dakkagun`.
- Explicit `unitEquipmentAssignments` maps this aggregate unit-level row to `Warbiker` only. The named Boss Nob/Biker Nob loadout remains separate.
- Converter tests: workflow #52868968831, **519 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52868968775 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `5f89ebe78d905697af66ef300cb27a2ca3c641e9`.

### Boyz / Rokkit Launcha and Nob parent allocation, PR #24

- Unit-scoped aliases map `Lance-rokettes` to `Rokkit Launcha` and `Kombi-karbo` to `Kombi-skorcha`; `Lance-rokettes` is explicitly assigned to ordinary `Boy` models.
- Both ALN Rokkit Launcha profiles match the pinned catalogue Blasta and Busta profiles. Both Kombi-karbo profiles match the Kombi-skorcha Shoota and Skorcha modes, including hit handling and relevant keywords.
- The two 20-model Boyz selections now resolve: 18 ordinary Boyz plus two Boss Nob models, with two Rokkit Launcha selections allocated to Boy models and the Nob's `Kombi-skorcha + Power Klaw` composite parent selected exactly.
- The two 11-model selections stay blocked because each Boss Nob's `Kombi-skorcha + Kustom Choppa + Power Klaw` cannot be represented by one legal catalogue parent. No illegal bundle was inferred.
- Converter tests: workflow #52875712189, **521 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52875712180 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `19c31aae9c45fce191553c0638e5aef97a8e5231`.

### Deffkopta / shared choppa mapping, PR #25

- Unit-scoped alias: `Kopters d'la Mort: Kikoup' → Choppas`.
- Source-backed tests confirm exact numeric profile matches for `Kalibr' → Slugga`, `Kikoup' → Choppas`, and `Lames kitourn' → Spinnin' blades`, including relevant keywords.
- The ALN `Lance-rokettes - Kiklat’` profile matches catalogue `Rokkit launcha - Blasta`, including Blast 2.
- The ALN `Lance-rokettes - Kikass` profile matches the catalogue Busta numeric characteristics, but the pinned catalogue adds Lethal Hits, which is absent from the source profile. Therefore no alias is added and the Deffkopta card stays blocked.
- The other three shared wargear items are children of two competing Wargear 1 parent bundles. Without a verified Rokkit match, the bundle cannot be chosen safely.
- Converter tests: workflow #52876335632, **523 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52876335617 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `938d004e9948133ae8965d2378c4953007637e5e`.

All listed changes were merged to the feature branch, not to `main`.

## Resolver outcome

**12 of 15 selections ready; 3 remain blocked.** All fifteen source selections route to catalogue candidates. Two 11-model Boyz cards retain incompatible Nob loadouts, and one Deffkopta card still has unresolved equipment allocation and parent-choice evidence that prevent a full-roster export.

| ALN selection | Expanded count | Catalogue candidate | Ready | Observed blocker |
|---|---:|---|---:|---|
| Ghazghkull Thraka | 1 | Ghazghkull Thraka | 1 | None |
| Boyz | 4 | Boyz | 2 | The two 20-model cards resolve with exact Rokkit Launcha-to-Boy allocation and a legal Kombi-skorcha / Power Klaw Nob bundle; the two 11-model cards remain blocked by an incompatible three-item Nob loadout |
| Kamion | 2 | Trukk | 2 | None on these two source selections |
| Frimeurs | 2 | Flash Gitz | 2 | None; all three Fling' de luxe profiles match Snazzgun |
| Méganobz | 1 | Meganobz | 1 | None |
| Kopters d'la Mort | 1 | Deffkoptas | 0 | Kalibr', Kikoup' and Lames kitourn' profiles match, but they are shared by two composite parents; the Rokkit Busta profile differs by Lethal Hits, so the parent cannot be selected safely |
| Motards de guerre | 3 | Warbikers | 3 | None; aggregate Dakkafling' is assigned to the two Warbikers, and the named Boss Nob loadout stays on Biker Nob |
| Kanonnière | 1 | Gunwagon | 1 | None |

The four Boyz rows are four separate ALN selections, not one row. The three Motards rows are also three separate selections. Do not collapse repeated cards when reporting readiness.

## Resolved: Frimeurs / Snazzgun

Both five-model Frimeurs selections route to Flash Gitz and resolve with no reported issues. The source provides these three named modes:

| ALN source profile | Pinned catalogue profile | Evidence |
|---|---|---|
| `Fling' de luxe - Dékoup'` | `Snazzgun - Cutta` | Range 12, A1, BS4+, S9, AP-3, D3+2; Hazardous and Melta 2 |
| `Fling' de luxe - Dakka` | `Snazzgun - Dakka` | Range 24, A3, BS4+, S6, AP-1, D2; Lethal Hits non-Monster/Vehicle and Sustained Hits 1 |
| `Fling' de luxe - Tir Fatal` | `Snazzgun - Kill Shot` | Range 36, A2, BS4+, S8, AP-2, D2; Hazardous |

The faction alias is scoped only to the Frimeurs unit; no global Orks weapon alias was introduced. The permanent profile test asserts all three modes, their relevant keywords, both repeated five-model cards and the expected resolver outcome.

## Resolved: Motards de guerre / Warbikers

Each of the three repeated Motards cards contains two ordinary Warbikers and one Boss Nob, represented by the catalogue's Biker Nob. The ALN separates the loadouts:
- Unit-level aggregate equipment: `Double Dakkafling’ (2)` and `Kikoup' (2)`.
- Named Boss Nob equipment block: `Double Kombi-rokette` and `Kikoup' kustom`.

The ALN `Double Dakkafling’` ranged profile is A6 / BS5+ / S5 / AP0 / D1 with Assault and Lethal Hits (non-Monster/Vehicle); it exactly matches the pinned catalogue `Dual Dakkagun` profile. The scoped alias maps it to `Dual Dakkagun`, while `unitEquipmentAssignments` assigns the aggregate count specifically to `Warbiker`. The two-model Warbiker selection's required Wargear 2 bundle is `Choppas, Dual Dakkagun`; the ALN `Kikoup'` count of two matches that bundle's Choppas profile.

The named Boss Nob remains independent. Its W4 profile identifies the catalogue Biker Nob, whose Wargear 1 parent is `Dual Kombi-rokkit, Kustom Choppa`. The two `Double Kombi-rokette` source modes match the Dual Kombi-rokkit Dakkagun and Busta Rokkit profiles; `Kikoup' kustom` matches Kustom Choppa. No named equipment is reassigned to the ordinary Warbikers and no aggregate count is subtracted from the Boss Nob.

The integration test validates all three repeated cards, their 2+1 model split, aggregate counts, named Boss Nob equipment block, numeric weapon profiles, keywords, and both catalogue composite parents. All three Motards reports now resolve to Warbikers with no issues.

## Resolved: 20-model Boyz / Rokkit Launcha

Both 20-model Boyz selections now resolve as 18 ordinary Boyz and two Boss Nob models. The source's aggregate `Lance-rokettes (2)` is explicitly assigned to the ordinary `Boy` model and maps to the catalogue's `Rokkit Launcha`. The ALN `Kiklat’` and `Kikass` modes match the catalogue Blasta and Busta profiles respectively, including range, attacks, hit skill, strength, AP, damage and Blast 2 on the Blasta mode.

The named Boss Nob block contains `Kombi-karbo` and `Pince énergetik'`. Their two Kombi-karbo modes match the catalogue `Kombi-skorcha` Shoota and Skorcha profiles; the Nob's equipment therefore selects the legal `Kombi-skorcha, Power Klaw` composite parent. The two repeated 20-model cards resolve with no issues. The ordinary Boy equipment is kept separate from the Nob equipment.

## Remaining blockers

### Boyz (two 11-model selections)

The parser preserves both 11-model cards as ten ordinary Boyz plus one Boss Nob, with each named Nob equipment block attached to the Nob record. Each of these cards lists `Kombi-karbo`, `Kikoup' kustom` and `Pince énergetik'` for that one Nob.

The individual source profiles match the catalogue options `Kombi-skorcha`, `Kustom Choppa` and `Power Klaw`. However, the catalogue offers separate legal parent bundles for `Kombi-skorcha + Kustom Choppa` and `Kombi-skorcha + Power Klaw`; it does not offer one parent containing all three items. The two 11-model cards therefore remain blocked. Do not select one pair and silently discard the third weapon, or serialize an illegal combination.

### Kopters d'la Mort (one selection)

The three-model card routes to the pinned catalogue's Deffkoptas. PR #25 verified the shared weapon profiles against their exact catalogue entries:

| ALN profile | Catalogue profile | Result |
|---|---|---|
| `Kalibr'` | `Slugga` | Exact numeric match; Close-quarters and Lethal Hits (non-Monster/Vehicle) match |
| `Kikoup'` | `Choppas` | Exact melee profile match |
| `Lames kitourn'` | `Spinnin' blades` | Exact melee profile and keyword match: Abattage 1 / Cleave 1 and A Risque / Hazardous |
| `Lance-rokettes - Kiklat’` | `Rokkit launcha - Blasta` | Exact numeric and Blast 2 match |
| `Lance-rokettes - Kikass` | `Rokkit launcha - Busta` | Numeric characteristics match, but the catalogue adds Lethal Hits absent from ALN |

The two legal Wargear 1 composite parents are:
- `Choppas, Kustom mega-blasta, Slugga, Spinnin' blades`
- `Choppas, Rokkit launcha, Slugga, Spinnin' blades`

The three verified shared items belong to both parents and cannot distinguish them. The Rokkit selection would ordinarily distinguish the second parent, but the complete two-mode ALN Rokkit profile is not equivalent to the pinned catalogue profile because of the Busta keyword mismatch. The current unit-scoped `Kikoup' → Choppas` alias is safe and merged, but the full Deffkopta selection remains blocked. Do not alias `Lance-rokettes` or select a parent until that profile discrepancy is resolved by reliable source/catalogue evidence.

## Already-ready selections

The twelve verified selections are:
- Ghazghkull Thraka.
- Both Kamion cards, each mapped to Trukk.
- Both Frimeurs cards, each mapped to Flash Gitz.
- One Méganobz card.
- Both 20-model Boyz cards.
- All three Motards cards, mapped to Warbikers.
- Kanonnière, mapped to Gunwagon.

This is fixture-specific evidence, not a claim that every legal loadout for these units is supported.

## Export boundary

The complete 15-selection roster remains rejected while three selections are blocked. The permanent integration test verifies that:
- Full-roster export through `buildResolvedRosterArchiveFromResolution` is rejected.
- A deliberately partial diagnostic archive can serialize only the twelve verified selections.
- The resulting ROSZ reopens successfully, uses the pinned Orks catalogue root and revision, and contains no point-cost nodes or ALN point total.

Never describe that partial archive as the complete Bilhobbit army or as accepted by YellowScribe/TTS.

## Next actions

1. Investigate the two remaining 11-model Boyz cards only if ALN evidence or a catalogue revision reveals one legal parent for the named Nob's three-item loadout; preserve both blockers otherwise.
2. Investigate whether the Deffkopta Busta Lethal Hits discrepancy can be reconciled against an authoritative source or a corrected catalogue revision. Until then, keep the Deffkopta card blocked and do not infer a Wargear 1 parent.
3. Re-run the complete converter suite and independent faction catalogue audit after each integrated mapping.
4. Keep manual YellowScribe/TTS acceptance deferred until the end of faction coverage.

## Status

Orks remains **In progress**. This fourth roster now has permanent, passing parser, resolver and point-free partial-export coverage at **12/15 ready**. Three selections remain blocked: two 11-model Boyz cards with an impossible three-item Nob parent and one Deffkopta card whose Rokkit Busta profile and parent bundle remain unresolved. Manual YellowScribe and Tabletop Simulator acceptance remains deferred.
