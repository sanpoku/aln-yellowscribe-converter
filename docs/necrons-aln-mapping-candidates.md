# Necrons ALN mapping candidates

## Scope and pinned evidence

This is a source-backed coverage record for the pinned 11th-edition Necrons catalogue. It records the current ALN resolver outcomes, not a declaration of complete faction support.

The main public ALN fixture is Bigbess's 1,995-point list:

- Source page: https://40k.armylistnetwork.com/liste-2061548-2026_v11.html
- Fixture: `tests/fixtures/aln-necrons-2026-v11.html`
- Pinned catalogue: `tests/fixtures/necrons-11e/Necrons.cat`
- Source and catalogue attributions: `tests/fixtures/ALN-SOURCES.md` and `tests/fixtures/necrons-11e/ATTRIBUTION.md`

The legacy comparison fixture is Champêtre's 500-point list:

- Source page: https://40k.armylistnetwork.com/liste-2026757-necron_v11.html
- Fixture: `tests/fixtures/aln-necrons-500pt-legacy.html`

Both are exercised by `tests/necrons-parser.test.js`, which tests parsing, faction routing and complete resolution against the pinned Necrons catalogue.

## Verified resolver outcomes

### Bigbess 1,995-point roster

The parser extracts **18 selections, 54 models and 1,995 points**, including four attached `Meneur` entries and one `Appui` entry. The pinned-catalogue resolver marks **17/18 selections ready**.

The one blocked selection is the Tetrarch / Overlord. The archived ALN card explicitly lists three Wargear 1 items together: Tachyon arrow, Voidscythe and Resurrection Orb. The pinned Overlord model has one Wargear 1 group with a minimum and maximum of one parent choice, and its five available parent options are `Overlord's blade, Tachyon arrow`, `Resurrection Orb, Staff of light`, `Resurrection Orb, Voidscythe`, `Staff of light` and `Voidscythe`. No single parent option represents the three source items together, so this is a real source/catalogue loadout conflict rather than a French-name alias gap. The resolver preserves the report as blocked rather than selecting a convenient but illegal bundle. The unsupported `[Légion Maudite] Ankh de Destroyer` enhancement is retained as a visible note and does not fabricate a catalogue selection.

The Tetrarch regression now asserts the exact three-item ALN equipment inventory and inspects the pinned Overlord Wargear 1 group, its max-one constraint and all five available parent options; it therefore guards the exact reason the card is blocked rather than checking only that some warning mentions Wargear 1.

The test also explicitly checks several high-risk model-composition cases:

- **Ophydian Destroyers:** three models are split into one Plasmacyte bearer and two ordinary Destroyers.
- **Skorpekh Destroyers:** the two source squads preserve separate model groups and Plasmacyte quantities, including the conditional allowance in the six-model squad.
- **Named characters and specialists:** Imotekh, Nekrosor Ammentar, Lychguard, Canoptek Reanimator and the Plasmancer resolve with their checked model equipment and profiles.

The test also confirms that the resolved model total remains 54; it does not flatten specialist bearers into ordinary models.

### Champêtre 500-point legacy roster

The legacy list contains **5 selections, 18 models and 500 points**. The resolver accepts **3/5 selections**:

- The regular Tetrarch resolves to Overlord, including the catalogue-backed enhancement.
- The Translocation Shroud Tetrarch resolves to Overlord with Translocation Shroud, retaining the Warlord marker and its enhancement.
- The Plasmancer resolves with its catalogue equipment.

The ten-model Immortals squad and five-model Lychguard squad remain blocked. The old ALN page gives only aggregate equipment totals and no reliable per-model breakdown, so ArmyBridge does not invent the physical model loadouts.

## Alias and fail-closed boundaries

The built-in Necron configuration covers the verified French unit/model labels and weapon names used by these lists, including Imotekh, Nekrosor Ammentar, Skorpekh Lord, Ophydian Destroyers, Skorpekh Destroyers, Lychguard, Immortals, both Tetrarch variants, Lokhust units, Plasmancer and Canoptek Reanimator.

The remaining blockers are source- or catalogue-constrained, not unresolved spelling aliases:

1. The modern Tetrarch source requests Tachyon arrow + Voidscythe + Resurrection Orb simultaneously, while the Overlord catalogue offers five mutually exclusive Wargear 1 parent options and none contains that three-item combination.
2. The legacy Immortals and Lychguard cards omit per-model loadout composition.

These are deliberately retained as fail-closed cases. The tests validate the exact source records and the pinned catalogue; they do not prove every Necrons datasheet, weapon option, enhancement or list layout is covered.

## ROSZ export boundary

The complete Bigbess roster is **not exportable** while the Tetrarch's Wargear 1 combination remains ambiguous and constraint-invalid. The production all-or-nothing gate rejects the 18-card roster rather than dropping the blocked character silently.

A deliberately selected diagnostic subset containing the **17 verified cards** serializes successfully into a ROSZ archive. The integration test opens the archive, checks the embedded `.ros` document and game-system metadata, confirms the Necrons root catalogue ID/revision, and compares all exported top-level selections with the 17 ready resolver reports. This subset is a regression artefact, not a replacement for the complete submitted army list.

The 500-point legacy list also receives a partial-ROSZ regression. Its three validated selections serialize, the two aggregate-only squads remain omitted, and the Translocation Shroud Tetrarch retains the catalogue `Warlord` category in the actual `.ros` XML. The full five-card list is rejected by the same all-or-nothing gate.

The older Champêtre 500-point source remains a separate compatibility case: its Tetrarch variants and Plasmancer resolve, while its Immortals and Lychguard compositions remain blocked because the source omits per-model equipment allocation. The Warlord flag remains preserved in the resolved shroud-Tetrarch record.

## Verification

The latest full branch workflow passed on code/test commit `e6879e74a3f5f3425ef1c23e17745a2380c582cf`: **499 tests passed, 0 failed, 0 skipped** ([GitHub Actions #52800646031](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52800646031)). The Necrons regression asserts the exact three-item ALN Wargear 1 inventory, the pinned Overlord group's max-one rule, and all five catalogue parent bundles and their child equipment. The suite also preserves the 1,995-point / 18-selection / 54-model roster, the 17/18 ready result, Plasmacyte model composition, and the partial-ROSZ versus full-list export boundary.

Necrons remains **In progress** in `docs/faction-coverage-matrix.md`. Full faction-wide catalogue coverage and manual YellowScribe / Tabletop Simulator acceptance remain open.
