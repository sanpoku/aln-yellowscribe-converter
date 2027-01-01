# Unitqc2 twenty-first Orks source: catalogue audit

## Source and provenance

- Public ALN list: [2000 - Orks by Unitqc2](https://40k.armylistnetwork.com/liste-2092984-2000_orks.html).
- Author shown by the page: Unitqc2.
- Captured: 1 January 2027.
- Page modification date: 12 October (year not displayed).
- Heading: **2,000 points**.
- Actual ALN footer: **2,160 points / 75 models / 13 ALN army units**, 160 points over the advertised limit.
- Physical card rows: **15**. The `[2X] Gretchins` card expands to two resolver selections, yielding **16 selections / 75 models**.
- Archived source: `tests/fixtures/aln-orks-unitqc2-2092984-2000-orks.html`.
- Licence notice: ALN CC BY-NC-SA 3.0; source URL, author and capture metadata are recorded in `tests/fixtures/ALN-SOURCES.md`.

The parser preserves the page heading in the title and reads the actual roster total from the ALN footer. The 2,000-point heading and 2,160-point footer are kept as source metadata; neither is used to infer equipment or written to YellowScribe/TTS ROSZ.

## Pinned catalogue

The resolver uses the repository's pinned Orks catalogue pack:

- Root: `Xenos - Orks`.
- Catalogue ID: `a55f-b7b3-6c65-a05f`.
- Catalogue revision: `10602`.
- Fixture files: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`.

## Parser verification

The permanent parser regression verifies:

- Exact source title, plus the 2,160-point footer total.
- 16 expanded selections and 75 models.
- The exact unit sequence, including both Mekadakka and Boit'kitu cards and two separate Gretchins selections.
- Warlord, Leader and Support labels.
- Mixed Chokboyz composition (four Chokboyz and one Boss Nob).
- Named Boss Nob equipment for Chokboyz, Kommandos and Kass'Tanks.
- The two Boit'kitu selections retain their distinct model counts (4 and 6).

The parser test is `tests/orks-unitqc2-twenty-first-parser.integration.test.js`.

## Resolver result

<summary>**10 of 16 selections ready; 50 of 75 models approved.**</summary>

| ALN selection | Catalogue match | Models | Result |
|---|---|---:|---|
| Boss de Guerre | Warboss | 1 | Ready |
| Mekadakka de gros mek (first card) | Big Mek Dakkarig | 2 | Ready; ambiguous enhancement warning only |
| Mekadakka de gros mek (second card) | Big Mek Dakkarig | 1 | Ready |
| Kamion | Trukk | 1 | Blocked: model/equipment and catalogue choice constraints |
| Chokboyz | Stormboyz | 5 | Ready; four Stormboy + one Nob |
| Frimeurs | Flash Gitz | 10 | Ready; ambiguous enhancement warning only |
| Mek | Mek | 1 | Blocked: Outils de Gros Mek profile conflict |
| Gretchins (copy 1) | Gretchin | 10 | Ready |
| Gretchins (copy 2) | Gretchin | 10 | Ready |
| Kass'Tanks | Tankbustas | 6 | Blocked: Rokette Pulsor and Boss Nob Wargear 2 constraints |
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | 1 | Blocked: Outils de Gros Mek profile conflict |
| Kommandos | Kommandos | 10 | Blocked: ambiguous Kalibr' and mutually exclusive equipment groups |
| Méganobz | Meganobz | 6 | Blocked: no unique model/loadout parent |
| Nazdreg | Nazdreg | 1 | Ready |
| Boit'kitu (4) | Killa Kans | 4 | Ready |
| Boit'kitu (6) | Killa Kans | 6 | Ready |

### Non-blocking warnings

Two enhancement ownership ambiguities remain recorded without blocking their core unit selections:

- First Mekadakka de gros mek card: `[Bande de Dreds] Bergé des Bot'`. Two Big Mek Dakkarig models are present and the physical bearer is not identified.
- Frimeurs: `[Bouzilleurs] Dakka Super Lux`. The enhancement owner is not identified among the Flash Git models.

Neither warning creates a guessed model assignment or an invented catalogue selection.

### Remaining blockers

**Kamion → Trukk.** The unit alias identifies the candidate root, but the model/equipment resolution does not produce a unique ready selection. The source lists Double Gros Fling’, Lance-rokettes, Bélié pointu, Pince katrap' and Scie Kibuzz. The pinned Trukk catalogue separates optional equipment across Wargear 1, Wargear 2 and Wargear 3 groups. No new alias or parent allocation is introduced from name similarity alone.

**Mek → Mek and Gros Mek avec Kanon Shokk → Big Mek with Shokk Attack Gun.** In both cases the ALN `Outils de Gros Mek` profile conflicts with the corresponding catalogue Toolz profile. The existing profile-mismatch guard is retained; the shared French name is not allowed to override the numeric mismatch.

**Kass'Tanks → Tankbustas.** The source's `Rokette Pulsor` does not match a selectable catalogue option in this roster. The Boss Nob's equipment also violates the pinned catalogue Wargear 2 quantity/choice constraints. The separate Adi-specific Pulsa Rokkit mapping is not broadened to this different loadout.

**Kommandos → Kommandos.** The resolver reports an ambiguous `Kalibr'` mapping between catalogue options. ALN provides aggregate and named-model data, but not a unique bearer allocation that satisfies the catalogue's mutually exclusive Wargear groups. No loadout is flattened or redistributed across models to force a match.

**Méganobz → Meganobz.** The unit root is a candidate, but model resolution remains unresolved. The source inventory combines `Fling' kustom`, `Arme kombinée` and `Paire de Diskeuz'`; these do not establish one unique legal catalogue parent bundle for the six models. No generic alias is added.

## ROSZ export gate

- Full 16-selection roster: **rejected**, because six selections are not ready.
- Diagnostic partial ROSZ: **10 approved selections only**.
- Catalogue root/revision are retained and checked after reopening the archive.
- Serializer regression checks that no `cost`, `name="pts"` or total-points fields are present.
- The ALN heading/footer point values are not written into the archive.

The resolver integration test is `tests/orks-unitqc2-twenty-first-resolver.integration.test.js`.

## CI validation

Validated code/test commit: `a1263d70dad4ab0fa971eb46dc792f5d88a7d62f`.

- Converter workflow [#53203683029](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53203683029): **588/588 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53203683017](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53203683017): **success**.

This is a fixture-specific audit. It does not mark the Orks faction complete and does not establish manual YellowScribe or Tabletop Simulator acceptance. The source-specific blockers remain in place until stronger catalogue/profile evidence becomes available.
