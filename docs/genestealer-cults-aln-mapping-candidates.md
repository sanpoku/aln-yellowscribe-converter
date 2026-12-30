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

The source fixture is parsed against the measured footer totals and the pinned faction root. It contains **23 parsed roster rows**, including separate attached-character/support rows, while the ALN footer counts **16 independent units**. Four selections now resolve: the three Goliath Truck records, deliberately kept as separate top-level cards, plus the Acolyte Hybrids with Hand Flamers card. The Hand Flamer Acolyte card preserves one Acolyte Leader and four standard Acolyte Hybrids. Its separate Leader `.figs` block assigns Hand flamer and Leader's cult weapons to the Leader; the unit-level quantities then resolve the standard Hybrids' Hand flamer, two Demolition charges, Cult Icon and four Cult claws and knife without counting the Leader's items twice. The second Acolyte card, Hybrides Acolytes avec pistolets mitrailleurs, is matched to the Autopistol catalogue entry and preserves the same one-Leader / four-Hybrid composition, but remains blocked: the aggregate Cult claws and knife selection matches two mutually exclusive Hybrid bundles, one paired with Autopistol and one paired with Cult Icon. The source does not prove which bundle is selected for each of the four standard Hybrids, so no allocation is guessed. The three Benefictus rows still resolve their two-mode Psionic Cascade option through an explicit profile alias but remain blocked by the melee weapon profile discrepancy below. The Atalan Jackals card also resolves its model split from source evidence as four standard Atalan Jackals and one separately labelled Atalan Wolfquad. The four standard models' Atalan small arms and Close combat weapons resolve from their aggregate quantities; the Wolfquad's matching Atalan small arms and Close combat weapon also resolve. Its `Mitrailleuse` remains blocked: ALN lists Rapid Fire 3 only, while the pinned catalogue Heavy stubber adds Assault. A unit-scoped `equipmentProfileBlocks` guard records this keyword contradiction, so the numeric-only weapon comparison cannot silently mark the card ready. The catalogue's Heavy stubber default remains visible in diagnostic model details, but the card is not included in the resolved export subset.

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

- The Hand Flamer Acolyte card now resolves with one Acolyte Leader and four standard Hybrids. The Leader's named Hand flamer / Leader's cult weapons block is kept separate, while the standard Hybrid inventory resolves to one Hand flamer, two Demolition charges, one Cult Icon and four Cult claws and knife. The Autopistol Acolyte card remains blocked: its aggregate Cult claws and knife count matches two mutually exclusive bundles (Autopistol + Cult claws, or Cult claws + Cult Icon), and the ALN source does not uniquely allocate those bundles across the four Hybrids.
- The three repeated Neophyte cards each preserve ten models, one named Neophyte Leader and nine standard Hybrids. The Leader's ALN `.figs` block lists Hybrid firearm, Autopistol and Power weapon together. The pinned catalogue's Wargear 3 group permits only one parent bundle: `Anointed pistol, Power weapon` or `Close combat weapon, Hybrid firearm` (besides the Chainsword bundle), so no single legal choice represents the Leader's complete ALN combination. The unit-level counts for five Hybrid firearms, five Autopistols, nine close-combat weapons and four distinct special-weapon rows also need exact allocation among the nine standard models. All three cards remain blocked; the regression keeps this source/catalogue boundary explicit.
- Hybrid Metamorphs similarly require a distinct Metamorph Leader and standard Metamorph model split, with the correct mutation and weapon options preserved.
- Atalan Jackals now have a verified 4+1 model split, and shared small-arms / close-combat selections resolve. The Wolfquad remains blocked because ALN Mitrailleuse lists Rapid Fire 3 but omits the Assault keyword on the pinned catalogue Heavy stubber. This is recorded via a scoped equipment-profile block rather than accepted from numeric stats alone.
- The three attached Benefictus records resolve both Psionic Cascade firing modes but remain blocked by the source/catalogue melee profile conflict (ALN A1, WS4+, S4 versus catalogue A2, WS3+, S3). Patriarch enhancements that are not present in the pinned base catalogue remain notes or blockers; they are not silently converted into unrelated catalogue selections.
- Achilles Ridgerunner wargear must resolve to the exact pinned options and profiles before that card can become exportable.
- Attached characters such as Benefictus and Biophagus remain separate ALN records where the page marks them as attachments; they must not be double-counted as independent units in the source footer.

## ROSZ export boundary

The complete 2,000-point roster remains **not exportable** while unresolved card or attached-character records remain. The production all-or-nothing gate rejects the full resolution rather than silently dropping those records.

The regression test builds a diagnostic archive from resolution.resolvedUnits, reopens the ROSZ, verifies the Warhammer 40,000 game-system ID and Genestealer Cults root catalogue ID/revision, and compares every exported top-level selection with the exact set of resolver reports marked ready. The verified subset now contains four cards: the three distinct Goliath Truck records and one Acolyte Hybrids with Hand Flamers selection. The Autopistol Acolytes remain excluded because the Cult claws and knife aggregate does not uniquely identify one of the two mutually exclusive catalogue bundles. The three Benefictus cards remain excluded because, although their Psionic Cascade is resolved, their melee profile remains incompatible with the pinned catalogue. Atalan Jackals is also excluded: the four-plus-one composition and common equipment are identified, but the Wolfquad's Heavy stubber keyword conflict remains blocking. The full-list export path must still reject the unresolved source roster. This diagnostic archive is a verified subset, not the complete submitted army.

## Automated validation

The source-backed fixture and integration tests are in:

- `tests/genestealer-cults-catalogue.integration.test.js`
- `tests/fixtures/aln-genestealer-cults-bio-tibs.html`
- `tests/fixtures/genestealer-cults-11e/`

The integration suite covers the measured footer totals, the 23 parsed roster rows versus 16 independent footer units, faction routing, the pinned root and linked library, both Acolyte Leader `.figs` loadouts, the exact Hand Flamer / Demolition charges / Cult Icon allocation for the four standard Hybrids, the retained Autopistol composite-bundle ambiguity, the two-profile Benefictus Cascade mapping and melee-profile blocker, the Atalan Jackals 4+1 model split, the scoped Wolfquad Heavy stubber keyword block, partial ROSZ serialization and full-roster rejection. The complete converter suite passed **505/505 tests, 0 failures and 0 skipped** on merge commit [`213a15b`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/213a15b5bcdc39bfd0adc3855a99e60cf710d1cc): [run #52835580789](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52835580789). The focused catalogue pipeline suite also passed **50/50** ([#52835580688](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52835580688)). The Acolyte PR validation passed the complete converter suite **505/505** and the independent faction catalogue audit ([#52834818704](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52834818704), [#52834818690](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52834818690)).

## Remaining scope

This report covers one public ALN list, not the complete Genestealer Cults datasheet, detachment, enhancement or equipment option space. Genestealer Cults remains **In progress** pending broader source coverage and resolution of the model-level equipment allocations. No manual YellowScribe or Tabletop Simulator acceptance is claimed.
