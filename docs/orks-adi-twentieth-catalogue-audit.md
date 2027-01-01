# Adi twentieth Orks catalogue audit

## Source and parser evidence

Public ALN source: [Orks : 11/12/2026](https://40k.armylistnetwork.com/liste-2116839-11_12_2026.html), by **Adi**. The page shows a modification date of **9 December** without a year. The snapshot was captured on 1 January 2027 and is archived as `tests/fixtures/aln-orks-adi-2116839-11-12-2026-v11.html`.

The ALN footer records **2,000 points / 76 models / 12 army units**. The parser preserves **16 physical card rows / 76 models**, rather than collapsing repeated entries by unit name. The sixteen rows include three separate Gretchins cards, two Kass'Tanks cards, two Appui Mek cards, two Nobz cards, and separate attached Leader rows for Nazdreg and Gros Mek. The Warlord marker remains attached to Ghazghkull Thraka, and both Kass'Tanks Boss Nob equipment blocks retain two Rokkit Pistols and one Choppa.

The fixture header records the source URL, author, capture date and ALN CC BY-NC-SA 3.0 notice. Source provenance is also listed in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The resolver uses the repository's fixed Orks catalogue fixture:

- Root catalogue: `Xenos - Orks`
- Catalogue ID: `a55f-b7b3-6c65-a05f`
- Revision: `10602`
- Root file: `tests/fixtures/orks-11e/Orks.cat`
- Matching game system: `tests/fixtures/orks-11e/Warhammer 40,000.gst`

## Resolver result

**13 of 16 selections are ready; 3 remain blocked.** The thirteen ready selections contain **73 models**. The complete 16-card roster export is rejected; a point-free diagnostic partial ROSZ contains exactly the thirteen approved selections.

Ready selections:

- Ghazghkull Thraka.
- Boss de Guerre → Warboss. Its unmatched `[Boss brutes] Méchant kom' un Squiggouth` enhancement remains a visible non-blocking warning.
- All three independent Gretchins → Gretchin cards.
- Méganobz → Meganobz.
- Nazdreg, retained as its own attached Leader selection.
- Both independent Kass'Tanks → Tankbustas cards.
- Frimeurs → Flash Gitz. Its ambiguous `[Bouzilleurs] Dakka Super Lux` enhancement remains a visible non-blocking warning.
- Both independent Nobz cards.
- Kopters d'la Mort → Deffkoptas.

The three blocked selections are the two Mek cards and the attached Gros Mek card:

| ALN card | Catalogue candidate | Exact evidence and retained blocker |
|---|---|---|
| Appui : Mek (two separate cards) | Mek | `Méga kalibr' kustom` matches `Kustom Mega-Slugga` exactly, including its 12-inch range, A3, BS4+, S8, AP-2 and D3 profile. However, the source `Outils de Gros Mek` melee profile is A3, WS3+, **S4**, AP0, D1, while catalogue `Mek's Toolz` is A3, WS3+, **S5**, AP0, D1. The source Strength mismatch blocks each Mek card; no alias bypasses the weapon-profile check. |
| Meneur : Gros Mek | Big Mek | The source `Méga-klateur kustom` is 24 inches, A3, BS5+, S9, AP-2, **D6**. The nearest candidate `Kustom mega-blasta` is 24 inches, A3, BS4+, S9, AP-2, **D3**. Both the Hit and Damage characteristics differ, so the equipment remains unmatched. |

## Source-backed composite resolutions

Three previously unresolved loadouts now resolve using the pinned catalogue structure and exact Adi roster fingerprint (`Orks : 11/12/2026 [2000 points]`, 16 selections, 76 models):

- **Kass'Tanks:** each source card resolves to five Tankbustas plus one Nob. The ordinary Tankbustas select Busta Rokkit Launcha and Gitstikka; the source's single `Rokette Pulsor` is mapped to the once-per-unit `Pulsa Rokkit` component in the matching composite option. The named Nob keeps two Rokkit Pistols and one Choppa. This bundle satisfies the catalogue's Wargear groups.
- **Nobz:** each five-model card resolves to five Nobs with the exact `Kombi-rokkit, Kustom Krumpa` composite parent. The two firing modes of ALN `Kombi-rokette` match the catalogue Kombi-rokkit profiles. Both source rows `Krazeuze Kustom` are represented by Kustom Krumpa in that same parent; this is a direct composite match, not a guessed model assignment.
- **Kopters d'la Mort:** the source's `Lance-rokettes` firing modes map to the two Rokkit launcha profiles. Combined with `Kalibr'` → Slugga, `Kikoup'` → Choppas and `Lames kitourn'` → Spinnin' blades, the full loadout selects the exact `Choppas, Rokkit launcha, Slugga, Spinnin' blades` Deffkopta parent. The new Lance-rokettes rule is conditional on this exact Adi list title / 16-selection / 76-model fingerprint, preventing changes to earlier Orks source fixtures.

These mappings do not change global catalogue constraints, unit points, equipment profile values or behaviour for other Orks rosters.

## Verification and export boundary

The focused parser regression preserves the title, footer totals, repeated card rows, Leader/Appui/Warlord labels and named Boss Nob equipment. The resolver regression checks all sixteen reports, the thirteen ready cards and 73 ready models, the three exact profile blockers above, the resolved composite loadouts, and a point-free ROSZ archive using only approved selections.

On code/test commit `550135146fea5ba074defecbca3e1358ab59d1e9`:

- Converter suite: **586/586 passed, 0 failed, 0 skipped**, workflow [#53191163873](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53191163873).
- Independent faction catalogue audit: succeeded, workflow [#53191163930](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53191163930).

The complete ALN list remains intentionally blocked because three source/catalogue weapon mismatches remain. The partial ROSZ is a diagnostic subset only; manual YellowScribe and Tabletop Simulator acceptance has not been performed. ALN points are source metadata only and are not written into the ROSZ.
