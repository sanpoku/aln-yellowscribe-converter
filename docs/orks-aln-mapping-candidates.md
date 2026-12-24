# Orks: source-backed ALN mapping candidates

## Scope and source

This report records the first Orks public roster exercised end-to-end by ArmyBridge against a pinned 11th-edition catalogue. It is a fixture-specific mapping result, not a declaration that the faction is complete.

- Public ALN list: [Orks : Liste 2000 point](https://40k.armylistnetwork.com/liste-2121227-liste_2000_point.html)
- Author shown by the page: Vulkan48.
- Page heading: “2000 point”; actual ALN roster total: **1,980 points**.
- Original displayed roster: 11 unit rows and 69 models.
- Parser result: **15 selections / 69 models**, because the `[4X]` Gretchins row is expanded into four separate unit selections.
- Archived HTML: `tests/fixtures/aln-orks-vulkan48-v11.html`.
- Source URL and author: `tests/fixtures/ALN-SOURCES.md`.

The ALN page carries a CC BY-NC-SA 3.0 notice. Its archived HTML is retained as a parser regression input with the source URL and author attributed; it is not presented as ArmyBridge-authored army content.

## Pinned catalogue

The integration uses the same fixed data revision as the application's catalogue archive:

- Repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Release: `bsdata-v1.6.2`
- Exact source revision: `3020ada1eab676da822502293880cc0828835bc8`
- Root file: `Orks.cat`
- Root catalogue name: `Xenos - Orks`
- Root catalogue ID: `a55f-b7b3-6c65-a05f`
- Root revision: `10602`
- Matching game-system file: `Warhammer 40,000.gst`

The files are stored under `tests/fixtures/orks-11e/`. Their CC BY 4.0 provenance and attribution to Alpaca Software and 40kdc community contributors are recorded in `tests/fixtures/orks-11e/ATTRIBUTION.md`.

## Automated outcome

The test suite in `tests/orks-catalogue.integration.test.js` validates the public-page parser and resolves every expanded selection against the pinned catalogue.

**13 of 15 selections are ready; 2 remain blocked.** The ready selections are Ghazghkull Thraka, Boss Snikrot, four Gretchin units, two Meganobz units, Nazdreg, one Warboss in Mega Armour, two Tankbusta/Kass'Tanks units and one Battlewagon.

The parser regression asserts the actual 1,980-point total, 15 expanded selections, 69 models, all Orks faction keywords, the four Gretchin copies, both five-model Meganobz squads and both six-model Kass'Tanks squads. It also checks the Kass'Tanks mixed composition: five Tankbustas plus one Boss Nob, with the Nob's equipment block kept separate.

The two selections that remain blocked are:

| ALN selection | Catalogue match | Observed issue |
|---|---|---|
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | The explicit ALN line `Outils de Gros Mek` has no safely resolved equipment mapping. The catalogue's default composite already contains Big Mek's Toolz and Shokk Attack Gun, but the explicit source line is still reported as unmatched and is not silently discarded. |
| Mek | Mek | The explicit ALN line `Outils de Gros Mek` has no safely resolved match to the Mek-specific `Mek's Toolz` entry. Although the catalogue default is present, the additional source line remains unmatched. |

Two other entries carry non-blocking unmatched-enhancement notes: the Warboss in Mega Armour and Battlewagon. They are still marked ready because the unresolved enhancements are preserved as notes rather than fabricated catalogue selections; this behavior is covered by the shared resolver's enhancement handling.

## Alias work included

The faction-scoped defaults in `faction-aliases.js` map the observed French ALN labels to the pinned catalogue vocabulary, including:

- `Gros Mek avec Kanon Shokk` to `Big Mek with Shokk Attack Gun`.
- `Rugissement de Mork` to `Mork's Roar`, with both Aimed and Point Blank profile rows.
- `Pétoire Grot` to `Grot Blasta`.
- `Arme kombinée` to `Kombi-weapon`, with its three catalogue firing profiles.
- `Diskeuz'` and `Paire de Diskeuz'` to `Killsaw` and `Twin Killsaws`.
- `Klateur Kustom X` to `Kustom Blasta X`, with its melee and three ranged profile variants.
- `Lance-rokettes Kikass` to `Busta Rokkit Launcha`, with Standard and Hunter profile rows.
- `Plant’zig` to `Gitstikka`, and `Marteau kikraz` to `Smash Hammer`.

These aliases are limited to the Orks catalogue scope and do not weaken catalogue min/max constraints. The two unresolved `Outils de Gros Mek` rows remain explicitly blocked: they have not been treated as interchangeable merely because the source uses one French label for two different catalogue equipment entries.

## Verification and status

The test file includes explicit expected results for 13 ready and two blocked selections, and contains no temporary diagnostic console output. Full branch GitHub Actions [run #51615496407](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51615496407) passed **232/232 tests across 22 test files**, on code/test commit `0a89c021c0f63d16f337a46add8adf10b98535f6`.

Orks remains **In progress**. This evidence covers one 1,980-point roster and its tested unit/equipment combinations, not every Orks unit, enhancement, option or list shape. Further public lists should exercise additional unit families and validate the unresolved Mek equipment mapping before broader support is claimed. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction coverage campaign is complete; no production deployment or merge to `main` was part of this verification.
