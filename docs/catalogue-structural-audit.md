# 40kdc faction catalogue structural audit

- Audit date: 2026-12-23
- Source: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Pinned source revision: `3020ada1eab676da822502293880cc0828835bc8`
- Source archive SHA-256: `2660e3017264075c06aeb41cf7e1ba3e85b74dff8d96df0712df2502f2542e07`
- Data licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)

## Result

The automated structural audit in `scripts/audit-faction-catalogues.js` completed successfully against all catalogue roots in the pinned archive.

| Measure | Result |
|---|---:|
| Catalogue roots | 37 |
| Catalogue files audited (root + dependencies) | 52 |
| Root unit-name entries | 4,063 |
| Root links traversed | 4,879 |
| Root links resolved to targets | 4,879 |
| Nested entry links traversed | 10,780 |
| Category definitions indexed | 2,174 |
| Category links traversed | 8,334 |
| Model entries discovered | 3,483 |
| Unresolved root targets | 0 |
| Unresolved catalogue dependencies | 0 |
| Unresolved nested entry links | 0 |
| Unresolved category links | 0 |
| Unit/model root links without model entries | 0 |
| Model entries without a direct `Unit` profile | 12 |

## Per-root coverage

Counts are structural inventory counts from the audit: unit-name entries, root links, model entries, and model entries without their own `Unit` profile.

| Faction / root | Unit-name entries | Root links | Model entries | Missing direct Unit profiles |
|---|---:|---:|---:|---:|
| Aeldari | 245 | 342 | 98 | 0 |
| Drukhari | 106 | 126 | 54 | 0 |
| Chaos Daemons | 99 | 99 | 123 | 0 |
| Chaos Knights | 85 | 85 | 101 | 0 |
| Chaos Space Marines | 136 | 136 | 172 | 0 |
| Death Guard | 61 | 61 | 65 | 0 |
| Emperor's Children | 48 | 48 | 54 | 0 |
| Thousand Sons | 59 | 59 | 64 | 0 |
| Chaos Titanicus Traitoris | 24 | 24 | 24 | 0 |
| World Eaters | 55 | 55 | 64 | 0 |
| Genestealer Cults | 144 | 168 | 115 | 5 |
| Adepta Sororitas | 177 | 214 | 134 | 0 |
| Adeptus Custodes | 141 | 155 | 112 | 0 |
| Adeptus Mechanicus | 90 | 90 | 130 | 0 |
| Adeptus Titanicus | 55 | 55 | 83 | 0 |
| Agents of the Imperium | 56 | 56 | 83 | 0 |
| Astra Militarum | 288 | 423 | 185 | 5 |
| Black Templars | 70 | 70 | 101 | 0 |
| Blood Angels | 70 | 70 | 98 | 0 |
| Dark Angels | 71 | 71 | 104 | 0 |
| Deathwatch | 60 | 60 | 101 | 0 |
| Grey Knights | 138 | 180 | 117 | 0 |
| Imperial Fists | 57 | 57 | 85 | 0 |
| Imperial Knights | 61 | 61 | 90 | 0 |
| Iron Hands | 57 | 57 | 85 | 0 |
| Raven Guard | 57 | 57 | 85 | 0 |
| Salamanders | 57 | 57 | 85 | 0 |
| Space Marines | 530 | 833 | 315 | 1 |
| Space Wolves | 76 | 76 | 111 | 0 |
| Ultramarines | 63 | 63 | 98 | 1 |
| White Scars | 57 | 57 | 85 | 0 |
| Leagues of Votann | 97 | 116 | 32 | 0 |
| Necrons | 162 | 180 | 53 | 0 |
| Orks | 187 | 243 | 64 | 0 |
| T'au Empire | 174 | 209 | 56 | 0 |
| Tyranids | 150 | 166 | 57 | 0 |
| Unaligned Forces | 0 | 0 | 0 | 0 |

## Model entries with no direct Unit profile

The 12 entries below are present in the catalogue hierarchy and have model selections. They do not carry a direct `Unit` characteristic profile of their own.

| Faction / root | Unit | Model |
|---|---|---|
| Genestealer Cults | Krieg Command Squad | Veteran Guardsman (Chainsword) |
| Genestealer Cults | Krieg Command Squad | Veteran Guardsman (Servo-scribes) |
| Genestealer Cults | Krieg Command Squad | Veteran Guardsman (Master Vox) |
| Genestealer Cults | Krieg Command Squad | Veteran Guardsman (Regimental Standard) |
| Genestealer Cults | Krieg Command Squad | Veteran Guardsman (Boltgun) |
| Astra Militarum | Krieg Command Squad | Veteran Guardsman (Chainsword) |
| Astra Militarum | Krieg Command Squad | Veteran Guardsman (Servo-scribes) |
| Astra Militarum | Krieg Command Squad | Veteran Guardsman (Master Vox) |
| Astra Militarum | Krieg Command Squad | Veteran Guardsman (Regimental Standard) |
| Astra Militarum | Krieg Command Squad | Veteran Guardsman (Boltgun) |
| Space Marines | Wardens of Ultramar | Dainal Komelius |
| Ultramarines | Wardens of Ultramar | Dainal Komelius |

For a model entry without a catalogue `Unit` profile, ArmyBridge can construct the profile from the corresponding ALN statline and the `.gst` characteristic identifiers. If ALN does not provide sufficient source characteristics, roster serialization must stop with an explicit error. The converter must never invent missing characteristics.

## What this audit does not certify

This is a catalogue-integrity audit, not a faction-completion certificate. It does not validate:

- French ALN unit names against every catalogue unit;
- all ALN model labels, mixed compositions, attached leaders, and duplicated unit markers;
- all equipment aliases, weapon profiles, linked/composite options, and min/max constraints;
- all enhancement representations;
- the final generated ROSZ in YellowScribe or Tabletop Simulator.

Every faction therefore remains **In progress** in `docs/faction-coverage-matrix.md` until its ALN mapping and automated regression coverage satisfy the completion criteria. Final YellowScribe/Tabletop Simulator acceptance remains intentionally deferred until all factions have reached technical completion.

## Attribution

The catalogue source data is a pinned snapshot from 40kdc-data, credited to Alpaca Software and 40kdc community contributors, under CC BY 4.0. See `NOTICE-40KDC-DATA.md` for the project attribution and source-file details. ArmyBridge is not an official product of the source project.
