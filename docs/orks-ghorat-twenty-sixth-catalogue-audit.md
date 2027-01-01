# Ghorat twenty-sixth Orks source: catalogue audit

## Source and provenance

- Public ALN list: [Orks : Equipe 2026 by Ghorat](https://40k.armylistnetwork.com/liste-2093604-equipe_2026.html).
- Author shown by the page: Ghorat.
- Page modification date: 22 October (year not displayed).
- Captured: 2 January 2027.
- ALN footer: **2,000 points / 76 models / 16 army units**.
- Physical card rows: **14**.
- Expansion: two [2X] rows (Boyz Alpagueurs and Gretchins) expand by two additional selections, producing **16 resolver selections / 76 models**.
- Archived source: tests/fixtures/aln-orks-ghorat-2093604-equipe-2026.html.
- Licence notice: ALN CC BY-NC-SA 3.0; source URL, author and capture metadata are recorded in tests/fixtures/ALN-SOURCES.md.

All 14 physical rows and their two repeated selections are retained independently. The 2,000-point total is source metadata only and is never written to ROSZ.

## Pinned catalogue

- Root: Xenos - Orks.
- Catalogue ID: a55f-b7b3-6c65-a05f.
- Catalogue revision: 10602.
- Fixture inputs: tests/fixtures/orks-11e/Orks.cat and Warhammer 40,000.gst.

## Parser verification

The permanent parser regression verifies:

- Exact title and footer, 14 physical rows, 16 expanded selections and 76 models.
- Exact expanded selection order.
- Warlord flag on Ghazghkull Thraka.
- Two Boyz Alpagueurs cards each split into nine Boyz Alpagueurs + one Nob Alpagueur, with named Nob equipment preserved.
- Two Gretchins cards remain separate.
- Chokboyz split into four Chokboyz + one Boss Nob.
- Kommandos split into nine Kommandos + one Boss Nob.
- Motards de guerre split into two Motards + one Boss Nob, including named Boss Nob equipment.
- Méganobz cards retain distinct six- and five-model sizes.
- Kariol' Kichass' retains its complete five-weapon inventory.

Parser test: tests/orks-ghorat-twenty-sixth-parser.integration.test.js.

## Resolver result

**14 of 16 selections ready; 65 of 76 source models approved.** All sixteen selections have a candidate root in the pinned catalogue.

| ALN selection | Candidate catalogue entry | Models | Result |
|---|---|---:|---|
| Ghazghkull Thraka | Ghazghkull Thraka | 1 | Ready |
| Boss Snikrot | Boss Snikrot | 1 | Ready |
| Nazdreg | Nazdreg | 1 | Ready |
| Boss de Guerre en Méga-armure | Warboss in Mega Armour | 1 | Ready |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | 1 | Ready |
| Trike Morkitu | Deffkilla Wartrike | 1 | Ready |
| Boyz Alpagueurs (copy 1) | Beast Snagga Boyz | 10 | Ready |
| Boyz Alpagueurs (copy 2) | Beast Snagga Boyz | 10 | Ready |
| Chokboyz (5) | Stormboyz | 5 | Ready |
| Gretchins (copy 1) | Gretchin | 10 | Ready |
| Gretchins (copy 2) | Gretchin | 10 | Ready |
| Kommandos (10) | Kommandos | 10 | Blocked: mixed mutually exclusive Wargear groups and catalogue max-one constraints |
| Méganobz (6) | Meganobz | 6 | Ready |
| Méganobz (5) | Meganobz | 5 | Ready |
| Motards de guerre (3) | Warbikers | 3 | Ready |
| Kariol' Kichass' | Kill Rig | 1 | Blocked: conditional effect absent from catalogue Stikka Kannon |

### Exact remaining blockers

**Kommandos.** The resolver can identify nine Kommando models and one Nob, but it cannot safely distribute the source's aggregate equipment over the individual models. The source includes mutually exclusive choices across separate catalogue groups:

- Wargear 1: None x5, Burna x1, Kustom Shoota x2, Rokkit Launcha x1.
- Wargear 2: Breacha Ram, Slugga x1, Choppas, Slugga x8.

The source does not identify a valid cross-group bearer allocation, so none is inferred. The pinned catalogue's Wargear 1 maximum-one constraint fails at four selections, and the Wargear 2 maximum-one constraint fails at two selections. The card remains blocked rather than flattening aggregate counts into a fabricated legal loadout.

**Kariol' Kichass' -> Kill Rig.** The root and one model resolve, and the source weapon inventory otherwise maps to candidate Kill Rig profiles. However, the ALN Kanon kipik' has a conditional anti-MONSTER/VEHICLE charge and Overwatch effect that is absent from the pinned catalogue's Stikka Kannon profile. This is a real effect-profile mismatch; the card remains blocked until the catalogue can represent the source rule exactly.

## ROSZ export gate

- Candidate root matches: **16 / 16**.
- Ready selections: **14 / 16**.
- Approved models: **65 / 76**.
- Complete 16-selection roster: **rejected**.
- Diagnostic partial ROSZ: exactly **14 approved selections / 65 models**.
- Serializer regression reopens the archive and rejects any cost element, pts field or pointsTotal / totalPoints / rosterPoints attribute.
- ALN point values are not serialized into the archive.

Resolver test: tests/orks-ghorat-twenty-sixth-resolver.integration.test.js. It asserts the exact fourteen-ready / two-blocked selection sets, 65 approved models and the point-free archive boundary.

## CI validation

Validated code/test commit: f3b7bf56cb900e880604b1a8449913707413270f.

- Converter workflow [#53216097404](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53216097404): **598/598 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53216097475](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53216097475): **success**.

This is a fixture-specific result, not a declaration that the entire Orks faction is complete. Manual YellowScribe and Tabletop Simulator acceptance has not been performed.
