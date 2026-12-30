# Genestealer Cults ALN mapping candidates

## Source roster and measured totals

- Public ALN source: [Bio par Tib's](https://40k.armylistnetwork.com/liste-2065505-bio.html).
- Author shown on the source page: Tib's.
- The page displays a modification label of 22 August; the year is not shown. The fixture was captured on 26 December 2026.
- The ALN footer reports **2,000 points / 102 models / 16 units**.
- The rendered page contains attached-character entries inside some roster rows. The fixture keeps those entries intact; tests distinguish attached-character records from the footer's count of independent units.
- The HTML fixture and source attribution are recorded in `tests/fixtures/ALN-SOURCES.md`. The source page carries ALN 40K's Creative Commons Attribution-NonCommercial-ShareAlike 3.0 notice (CC BY-NC-SA 3.0).

## Pinned catalogue

The integration tests use the unmodified Genestealer Cults catalogue from [40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to source commit `3020ada1eab676da822502293880cc0828835bc8` (`bsdata-v1.6.2`):

- Root file: `Genestealer Cults.cat`.
- Root catalogue: `Xenos - Genestealer Cults`, ID `3bdf-a114-5035-c6ac`, revision `10602`.
- Linked library: `Unaligned Forces.cat`, ID `581a-46b9-5b86-44b7`.
- Game system: `Warhammer 40,000.gst`, ID `sys-352e-adc2-7639-d610`, revision `10602`.
- Catalogue provenance and CC BY 4.0 attribution are recorded in `tests/fixtures/genestealer-cults-11e/ATTRIBUTION.md`.

## Resolver findings

The source fixture is parsed against the measured footer totals and the pinned faction root. It contains **23 parsed roster rows**, including separate attached-character/support rows, while the ALN footer counts **16 independent units**. **Eight selections now resolve**: the three Goliath Truck records, deliberately kept as separate top-level cards; the Acolyte Hybrids with Hand Flamers card; all three separate Hybrid Metamorphs cards, and the Achilles Ridgerunner. Each Metamorph card preserves one named Metamorph Leader plus nine standard Hybrid Metamorphs. Its Leader `.figs` block assigns one Hand flamer and Leader's cult weapons to the Leader. The aggregate unit inventory contains nine Hand flamers, nine Metamorph mutations and one Cult Icon; after subtracting the Leader's named Hand flamer, the catalogue model-group solver identifies one standard Metamorph with Cult Icon plus mutations and eight standard Metamorphs with Hand flamer plus mutations. The mutation option keeps both ALN profiles, Strike and Sweep, and matches the pinned catalogue's two Metamorph mutations profiles. The second Acolyte card, Hybrides Acolytes avec pistolets mitrailleurs, is now resolved with selective named-equipment subtraction. The `.figs` block confirms the Leader carries Autopistol plus Cult claws and knife; the squad aggregate count includes that Leader's Autopistol while the four standard Hybrids still have four Cult claws and knife. Subtracting only the named Autopistol leaves three Autopistols, four Cult claws and knife, and one Cult Icon for four standard models. The exclusive catalogue Wargear 1 bundles then have one exact partition: three Autopistol + Cult claws models and one Cult claws + Cult Icon model. Subtracting all named items removes one claw too many; subtracting none leaves the Leader's Autopistol in the standard-model count and cannot represent the Icon bearer. Both incorrect settings are covered by negative regression assertions. The three Benefictus rows still resolve their two-mode Psionic Cascade option through an explicit profile alias but remain blocked by the melee weapon profile discrepancy below. The Atalan Jackals card resolves its source-supported four-standard-Jackal / one-Wolfquad split; the shared small-arms and close-combat selections resolve, but the Wolfquad's `Mitrailleuse` remains blocked because ALN lists Rapid Fire 3 only while the pinned catalogue Heavy stubber adds Assault. A unit-scoped `equipmentProfileBlocks` guard records this keyword contradiction, so the numeric-only weapon comparison cannot silently mark the card ready. The two Purestrain Genestealer cards are routed and model-mapped but remain blocked because their ALN melee profile has Strength 4 while the pinned catalogue `Cult claws and talons` has Strength 6. The profile mismatch is reported explicitly and the cards stay outside the verified export subset. The Achilles Ridgerunner is now routed and its three weapon profiles match, but its source requests both Flare launcher and Spotter while the pinned model's Wargear 3 group has an explicit max-one constraint; the card therefore remains blocked. The three attached Biophagus records also expose an exact-profile blocker: ALN `Pistolet Mitrailleur` has BS4+, while catalogue `Autopistol` has BS3+. The alias is retained for routing, but profile-aware reporting keeps the three cards blocked. The Patriarch's `Serres de Patriarche` maps diagnostically to `Patriarch's claws`, but ALN lists Damage 2 while the pinned catalogue lists Damage 3; that card remains blocked, independently of its unsupported base-catalogue enhancement.

The faction alias block is scoped to xenos genestealer cults. Character and unit-specific equipment aliases are added only where the matching catalogue entries are explicit. Benefictus uses a dedicated multi-profile mapping: the single ALN equipment label **Cascade psionique** is backed by both source profiles, **Cascade psionique - Feu sorcier** and **Cascade psionique - Feu sorcier focalisé**, and maps to the catalogue's **Psionic Cascade** option. Both attack modes are therefore represented by one catalogue selection without flattening or losing either profile.

| ALN equipment label | Pinned catalogue entry |
|---|---|
| Cascade psionique | Psionic Cascade |
| Arme de corps à corps | Close combat weapon |
| Pistolet Mitrailleur | Autopistol |
| Familier Alchemicus | Alchemicus Familiar |
| Griffes et Serres de Cultiste | Cult claws and talons |
| Serres de Patriarche | Patriarch's claws |
| Arme de poing d'Atalan | Atalan small arms |
| Arme de corps à corps (Chacals Atalans) | Close combat weapon |
| Lance-flammes léger | Hand flamer |
| Charges de Démolition | Demolition charges |
| Icône du Culte | Cult Icon |
| Bio-armes de Leader | Leader's cult weapons |
| Griffes et poignard de Cultiste | Cult claws and knife |
| Mutations métamorphes | Metamorph mutations (Strike / Sweep) |
| Bio-armes de Leader (Métamorphes) | Leader's cult weapons |

These aliases only normalize names. The resolver still checks model ownership, option constraints and weapon profiles; a translated label is not sufficient to make a card ready.

### Confirmed Benefictus melee profile discrepancy

All three attached Benefictus rows now resolve the Psionic Cascade option and both of its ALN firing profiles. They remain blocked because the separately listed melee weapon does not match the pinned catalogue profile:

| Characteristic | ALN: Arme de corps à corps | Catalogue: Close combat weapon |
|---|---:|---:|
| Attacks | 1 | 2 |
| WS | 4+ | 3+ |
| Strength | 4 | 3 |
| AP | 0 | 0 |
| Damage | 1 | 1 |

The difference is substantive, not a translation issue. ArmyBridge keeps the three Benefictus records out of the verified export subset rather than substituting the catalogue weapon or treating the matching name as sufficient evidence.

## Remaining mapping risks

- The Hand Flamer Acolyte card resolves one Acolyte Leader and four standard Hybrids, keeping the Leader's named Hand flamer / Leader's cult weapons separate from the standard Hybrid inventory. The Autopistol Acolyte card now also resolves: its one named Leader's `.figs` block and squad-level quantities are interpreted with selective subtraction, leaving exactly three standard-model Autopistol bundles and one Cult Icon bundle, each with Cult claws and knife. The source-derived 3/4/1 counts uniquely satisfy the catalogue's exclusive Wargear 1 group.
- The three repeated Neophyte cards each preserve ten models, one named Neophyte Leader and nine standard Hybrids. The Leader's ALN `.figs` block lists Hybrid firearm, Autopistol and Power weapon together. The pinned catalogue's Wargear 3 group permits only one parent bundle: `Anointed pistol, Power weapon` or `Close combat weapon, Hybrid firearm` (besides the Chainsword bundle), so no single legal choice represents the Leader's complete ALN combination. The unit-level counts for five Hybrid firearms, five Autopistols, nine close-combat weapons and four distinct special-weapon rows also need exact allocation among the nine standard models. All three cards remain blocked; the regression keeps this source/catalogue boundary explicit.
- The three Hybrid Metamorphs cards are now fully resolved. Each one preserves a Metamorph Leader with Hand flamer / Leader's cult weapons and nine standard Metamorphs; the one Cult Icon bearer and eight Hand flamer bearers are assigned from the exact aggregate counts, and all nine receive Metamorph mutations. Both Strike and Sweep profiles are matched. A regression changes the Strike Strength and confirms the weapon option becomes unmatched rather than letting the alias bypass profile comparison.
- Atalan Jackals now have a verified 4+1 model split, and shared small-arms / close-combat selections resolve. The Wolfquad remains blocked because ALN Mitrailleuse lists Rapid Fire 3 but omits the Assault keyword on the pinned catalogue Heavy stubber. This is recorded via a scoped equipment-profile block rather than accepted from numeric stats alone.
- All three attached Biophagus records retain their model and equipment aliases but remain blocked by an exact pistol profile mismatch: ALN `Pistolet Mitrailleur` is BS4+, while catalogue `Autopistol` is BS3+. Profile-aware reporting records the candidate and the conflicting hit value instead of treating the alias as sufficient evidence.
- The Patriarch remains matched but not ready: ALN `Serres de Patriarche` is A5 / WS2+ / S6 / AP−2 / D2, while catalogue `Patriarch's claws` is A5 / WS2+ / S6 / AP−2 / D3. Its unsupported `Adaptation biomorphique` enhancement is a separate blocker; neither difference is bypassed by the equipment alias.
- The two Purestrain Genestealer squads (10 and 5 models) are routed to the pinned `Purestrain Genestealers` entry and resolve to the `Purestrain Genestealer` model, but both remain blocked: ALN `Griffes et Serres de Cultiste` is A4 / WS2+ / S4 / AP−2 / D1, while the catalogue `Cult claws and talons` is A4 / WS2+ / S6 / AP−2 / D1. A regression confirms that the name alias cannot bypass the Strength mismatch; a synthetic source profile corrected to S6 resolves, while the real S4 ALN rows remain excluded. The three attached Benefictus records resolve both Psionic Cascade firing modes but remain blocked by the source/catalogue melee profile conflict (ALN A1, WS4+, S4 versus catalogue A2, WS3+, S3). Patriarch enhancements that are not present in the pinned base catalogue remain notes or blockers; they are not silently converted into unrelated catalogue selections.
- The Achilles Ridgerunner is now routed with exact aliases for `Mitrailleuse jumelée` / `Twin heavy stubber`, `Mortier Lourd` / `Heavy mortar`, `Roues de tout-terrain` / `Armoured hull`, `Lance-leurres` / `Flare launcher` and `Scrutateur` / `Spotter`. All three weapon profiles match, but the pinned model's Wargear 3 group has an explicit maximum of one selection, and the source requests both Flare launcher and Spotter. The card remains blocked; the regression checks the group-level max-one constraint and keeps the card out of the diagnostic ROSZ.
- Attached characters such as Benefictus and Biophagus remain separate ALN records where the page marks them as attachments; they must not be double-counted as independent units in the source footer.

## ROSZ export boundary

The complete 2,000-point roster remains **not exportable** while unresolved card or attached-character records remain. The production all-or-nothing gate rejects the full resolution rather than silently dropping those records.

The regression test builds a diagnostic archive from `resolution.resolvedUnits`, reopens the ROSZ, verifies the Warhammer 40,000 game-system ID and Genestealer Cults root catalogue ID/revision, and compares every exported top-level selection with the exact set of resolver reports marked ready. The verified subset now contains **eight cards**: the three distinct Goliath Truck records, both Acolyte Hybrids loadouts, and all three separate Hybrid Metamorphs cards. The Autopistol Acolyte card resolves its named Leader plus four standard Hybrids; selective named-equipment subtraction leaves a unique three-Autopistol / one-Cult-Icon partition across the four standard models. The three Benefictus cards remain excluded because their melee profile remains incompatible with the pinned catalogue; the three Biophagus cards remain excluded by BS4+ versus BS3+ on the Autopistol; and the Patriarch remains excluded by ALN D2 versus catalogue D3 on Patriarch's claws, as well as its unsupported enhancement. Atalan Jackals is excluded because the Wolfquad's Heavy stubber adds an Assault keyword absent from the source Mitrailleuse profile. Both Purestrain Genestealer cards are excluded because the source Strength is 4 versus catalogue Strength 6. The Neophyte Leader's exclusive Wargear 3 conflict remains blocked. The Achilles Ridgerunner is also excluded because its Flare launcher and Spotter requests exceed the Wargear 3 max-one constraint. The full-list export path still rejects the unresolved source roster. This diagnostic archive is a verified subset, not the complete submitted army.

## Automated validation

The source-backed fixture and integration tests are in:

- `tests/genestealer-cults-catalogue.integration.test.js`
- `tests/fixtures/aln-genestealer-cults-bio-tibs.html`
- `tests/fixtures/genestealer-cults-11e/`

The integration suite covers the measured footer totals, the 23 parsed roster rows versus 16 independent footer units, faction routing, the pinned root and linked library, both Acolyte Leader `.figs` loadouts, the exact Hand Flamer / Demolition charges / Cult Icon allocation for the four standard Hybrids, the selective Autopistol named-equipment subtraction and the negative all-or-none count guards, the Achilles Ridgerunner's exact weapon-profile mappings and the XML max-one constraint that blocks its combined Flare launcher / Spotter request, the two-profile Benefictus Cascade mapping and melee-profile blocker, the three Biophagus BS4+ / BS3+ Autopistol mismatches, the Patriarch D2 / D3 claws mismatch, the Atalan Jackals 4+1 model split and scoped Wolfquad Heavy stubber keyword block, the two Purestrain squad counts and Strength 4 / Strength 6 profile refusal, the synthetic profile-corrected Purestrain case, the three Metamorph Leader / standard-model compositions and exact icon / Hand flamer / mutation allocation, both mutation modes, the negative Strike-profile mutation, partial ROSZ serialization and full-roster rejection. The merged feature branch now passes **512/512 full-suite tests, 0 failures and 0 skipped** on merge commit [`21c8702`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/21c8702dc5d9aa34cefde2d60a366f802bf2a2c6): [Full branch suite #52849056425](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52849056425). Focused checks on that merge also pass: catalogue pipeline **50/50** ([#52849056404](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52849056404)), ALN converter **62/62** ([#52849056320](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52849056320)), and Custodes integration **2/2** ([#52849056518](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52849056518)). The independent faction catalogue audit passed on the Acolyte selective-count PR head ([#52848666187](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52848666187)).

## Remaining scope

This report covers one public ALN list, not the complete Genestealer Cults datasheet, detachment, enhancement or equipment option space. Genestealer Cults remains **In progress** pending broader source coverage and resolution of the model-level equipment allocations. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
