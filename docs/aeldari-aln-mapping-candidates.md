# Aeldari ALN mapping candidates

## Scope and evidence

This is a source-backed coverage record for the pinned Aeldari / Craftworlds catalogue. It is not a declaration of complete faction support.

The public ALN fixture `tests/fixtures/aln-aeldari-2000pt-v11.html` comes from Dopeulien's 1,915-point list:

- Source page: https://40k.armylistnetwork.com/liste-2052887-aeldari_v11_l_02.html
- Fixture attribution: `tests/fixtures/ALN-SOURCES.md`
- Pinned catalogue: `tests/fixtures/aeldari-11e/Aeldari - Craftworlds.cat`
- Shared catalogue resources: `Aeldari - Aeldari Library.cat` and `Warhammer 40,000.gst`

The integration test loads this complete source page, parses its 17 selections, then passes every parsed selection through the pinned Craftworlds catalogue resolver.

## Verified full-roster outcome

The latest resolver changes produce **14 of 17 selections ready** and **3 selections blocked**. Both the primary Aeldari integration test and the secondary shared-catalogue integration test assert this result.

### Ready selections

The following source selections currently resolve without blocking:

- Avatar de Khaine
- Gardiens de Choc
- Eldrad Ulthran
- Conclave de Psycharques
- Lhykhis
- Two Guerriers Fantômes selections
- Gardes Fantômes
- Rangers
- Gardiens du Vent
- Grand Prophète Coureur Celeste
- Seigneur Fantôme
- Araignées Spectrales

Guardian Defenders now resolve: the ten ALN close-combat weapons are explicitly assigned to the ten Guardian Defender infantry models, while the Heavy Weapon Platform remains a separate eleventh model and retains only its own catalogue default. The Storm Guardian platform split resolves with the attached Serpent's Scale Platform and its Serpent shield. The Wraithlord's two Missile launchers and two Flamers are accepted by their catalogue groups. The Rangers report an ambiguous enhancement-owner warning, but the current resolver still marks that selection ready; it is not counted among the three blocked selections.

### Warp Spiders: unit-level Aspect Shrine Token and default slot

The ALN `Araignées Spectrales` selection carries one `Pion de Temple Aspect`. The pinned `Warp Spiders` unit entry (ID `57ec-47a8-a59a-6a46`) exposes the token in its unit-level `Wargear 3` selection group alongside `None`. That group requires exactly two selections, with one Aspect Shrine Token allowed for a five-model unit. The French label now maps to `Aspect Shrine Token`; the resolver keeps the explicit token choice and fills the second mandatory slot with the catalogue's declared `None` default. The unit is now ready, and the token remains assigned at unit level rather than being moved onto the Exarch.

### Shroud Runners: composite wargear exists, but pistol BS conflicts

The pinned Shroud Runner model (ID `a595-f6b8-d31d-eae8`) has exactly one `Wargear 1` composite option: `Close combat weapon, Long rifle, Scatter laser, Shuriken pistol`. The ALN Shuriken pistol profile is A1 / BS3+ / S4 / AP-1 / D1. The linked catalogue pistol (ID `dadf-32c1-035e-61c6`) is A1 / BS2+ / S4 / AP-1 / D1. The option is therefore present and part of the correct composite, but the BS mismatch prevents the source equipment from being treated as an exact profile match.

The ALN enhancement `[Voie de l'errant] Oeil de l'assassin` is attached to the squad-level record, which contains three identical Shroud Runners. No model-specific owner is identified, so the resolver retains the `ambiguous_enhancement` warning rather than assigning the enhancement to an arbitrary rider.

### Spiritseer: two enhancement outcomes and a weapon-profile conflict

The source Spiritseer group offers the composite `Shuriken pistol, Witch staff`. The catalogue profile for `Shuriken pistol` is A1 / BS2+ / S4 / AP-1 / D1, while the ALN pistol row is A1 / BS3+ / S4 / AP-1 / D1; the BS mismatch keeps both Spiritseer selections blocked. The separate `Stave of Kurnous` enhancement is a valid Spiritseer choice and now resolves through the French alias. `Mistweave` is not a valid replacement for `Rune de Brumes` because its catalogue restrictions point to a Shadowseer and another detachment.

### Blocked selections

1. **Spirite (two selections):** `[Conclave Spectral] Sceptre de Kurnos` now resolves to the Spiritseer-only `Stave of Kurnous`. `[Conclave Spectral] Rune de Brumes` remains unresolved because its nearest catalogue candidate, `Mistweave`, is restricted to a Shadowseer in another detachment. Both Spiritseer selections remain blocked because the source Shuriken pistol is BS 3+ while the linked catalogue `Shuriken pistol` profile is BS 2+; the other weapon characteristics match.
2. **Coureurs Mirages:** the Shroud Runner has one composite `Wargear 1` option containing Close combat weapon, Long rifle, Scatter laser and Shuriken pistol. The ALN Shuriken pistol is BS3+, while the linked catalogue pistol profile is BS2+; its other characteristics match. The `[Voie de l'errant] Oeil de l'assassin` enhancement is reported at unit level and has no unique physical owner among the three Shroud Runners.

These cases are deliberately fail-closed. No unsupported equipment, enhancement, or model allocation has been invented.

## Alias coverage

The faction defaults in `faction-aliases.js` cover the principal French unit and model labels used by this list. The Aeldari equipment aliases now include `Pion de Temple Aspect` → `Aspect Shrine Token`, and the enhancement aliases include `[Conclave Spectral] Sceptre de Kurnos` → `Stave of Kurnous`. `Rune de Brumes` is deliberately not aliased to `Mistweave`, because the catalogue restricts that enhancement to a Shadowseer in a different detachment.

This list validates those aliases against one real source roster; it does not establish complete unit, option, or enhancement coverage across all Aeldari datasheets.

## ROSZ export boundary

The full 17-selection roster is **not exportable** while both Spiritseer cards and the Shroud Runners remain blocked by weapon-profile or enhancement-owner ambiguity. The production all-or-nothing gate rejects the complete list instead of dropping those three cards.

A deliberately selected diagnostic subset containing the **14 verified selections** serializes successfully into a ROSZ archive. The test reopens the archive, checks the embedded `.ros` document and shared Warhammer 40,000 game-system metadata, verifies the Craftworlds root catalogue ID/revision, and compares the exported top-level selections with the 14 ready resolver reports. This subset is a regression artefact, not a replacement for the complete submitted army list.

## Verification

The full branch workflow passed on commit `209c346d4ad75f5cf842e0612181e4aff6431924`: **312 tests passed, 0 failed** ([GitHub Actions #51870746281](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51870746281)). The Aeldari tests cover the 1,915-point / 17-selection source list, 14 ready selections, the three fail-closed Spiritseer/Shroud Runner cases, partial ROSZ serialization, and rejection of the full roster.

Aeldari remains **In progress** in `docs/faction-coverage-matrix.md`. Full faction-wide cataloguing and manual YellowScribe / Tabletop Simulator acceptance remain open.
