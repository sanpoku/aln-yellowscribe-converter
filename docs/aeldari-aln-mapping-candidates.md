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

The latest full branch suite confirms **13 of 17 selections ready** and **4 selections blocked**. The result is asserted in `tests/aeldari-catalogue.integration.test.js`.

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

Guardian Defenders now resolve: the ten ALN close-combat weapons are explicitly assigned to the ten Guardian Defender infantry models, while the Heavy Weapon Platform remains a separate eleventh model and retains only its own catalogue default. The Storm Guardian platform split resolves with the attached Serpent's Scale Platform and its Serpent shield. The Wraithlord's two Missile launchers and two Flamers are accepted by their catalogue groups. The Rangers report an ambiguous enhancement-owner warning, but the current resolver still marks that selection ready; it is not counted among the four blocked selections.

### Blocked selections

1. **Spirite (two selections):** the source includes the enhancements `[Conclave Spectral] Sceptre de Kurnos` and `[Conclave Spectral] Rune de Brumes`, for which the pinned pack exposes no matching enhancement selection. The named Spiritseer equipment also includes a Shuriken pistol that has no matching model equipment option in this catalogue version.
2. **Araignées Spectrales:** `Pion de Temple Aspect` is present in the ALN equipment row but has no matching catalogue model-equipment option.
3. **Coureurs Mirages:** the `[Voie de l'errant] Oeil de l'assassin` enhancement has no unique physical owner among the three Shroud Runners, and the source's Shuriken pistol does not match a model equipment option in the pinned pack.

These cases are deliberately fail-closed. No unsupported equipment, enhancement, or model allocation has been invented.

## Alias coverage

The faction defaults in `faction-aliases.js` already cover the principal French unit and model labels used by this list, including Avatar de Khaine, Spirite, Gardiens de Choc, Conclave de Psycharques, Gardiens Défenseurs, Araignées Spectrales, Guerriers Fantômes, Gardes Fantômes, Coureurs Mirages, Gardiens du Vent, Grand Prophète Coureur Celeste and Seigneur Fantôme. Equipment aliases and profile aliases cover the corresponding weapon names and split profile rows.

This list validates those aliases against one real source roster; it does not establish complete unit, option, or enhancement coverage across all Aeldari datasheets.

## Verification

Full GitHub Actions run [#51665174193](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51665174193), on the test commit `0342e6c200c5f739574eb61babc1d662467c7849`, reports **246 tests passed, 0 failed**. The latest Guardian Defender allocation test confirms ten infantry close-combat weapons are not copied onto the separate platform model.

Aeldari remains **In progress** in `docs/faction-coverage-matrix.md`. Full faction-wide cataloguing and manual YellowScribe / Tabletop Simulator acceptance remain open.
