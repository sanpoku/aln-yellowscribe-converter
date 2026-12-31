# Orks: Zinzi eighth roster catalogue audit

## Source and pinned catalogue

- Public ALN source: [Les Orks en V11 by Zinzi](https://40k.armylistnetwork.com/liste-2095216-les_orks_en_v11.html)
- Archived fixture: `tests/fixtures/aln-orks-zinzi-2095216-v11.html`
- Source author, URL and CC BY-NC-SA 3.0 attribution: `tests/fixtures/ALN-SOURCES.md`
- Source page displays a modification date of **9 November**; the year is not shown in the captured page.
- ALN footer: **2,000 points / 54 models / 14 ALN units**.
- Parser preserves **17 separately rendered card records / 54 models**, including three attached leader/support records.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, revision 10602.
- Parser regression: `tests/orks-zinzi-eighth-parser.integration.test.js`
- Resolver/profile and export regression: `tests/orks-zinzi-eighth-resolver.integration.test.js`

The 14-unit ALN footer excludes three separately displayed attached characters. The parser therefore preserves 17 distinct card records without merging by unit name. Point values are retained as source metadata only; they do not participate in catalogue resolution and are never written to ROSZ.

## CI evidence

PR #35 is the eighth Orks source integration and targets `feat/all-factions-resolution-v2`, not `main`.

- Converter workflow [#52950581724](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52950581724) on code head `0087f511a1f65216ebe5df747680a91be689fef2`: **546 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#52950581709](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52950581709) on the same head: succeeded.
- The regression covers the exact 13-card ready set, four remaining blockers and a point-free diagnostic partial ROSZ containing only the 13 ready cards. It also proves that the complete 17-card roster is rejected by the all-cards export gate.

## Resolver outcome

**13 of 17 selections ready; 4 remain blocked.** This is a fixture-specific result, not a claim that the Orks faction is complete.

| ALN selection | Catalogue candidate | Ready | Evidence |
|---|---|---:|---|
| Ghazghkull Thraka | Ghazghkull Thraka | 1 | Exact |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | 1 | Exact model profile, Beastchoppa Standard/Hunter, Squigosaur's Jaws and Slugga |
| Mekadakka de gros mek | Big Mek Dakkarig | 1 | Exact scoped profile mapping |
| Boyz Alpagueurs | Beast Snagga Boyz | 1 | Exact 9 + 1 composition and named Nob allocation |
| Chokboyz | Stormboyz | 1 | Four ordinary Stormboys receive aggregate Kalibr'; Boss Nob remains separate |
| Méganobz | Meganobz | 1 | Three Kustom Shoota + Power Klaw models, legal composite parent |
| Boss de Guerre | Warboss | 1 | Two Kombi-skorcha firing modes and Power Klaw match |
| Groboss | Bigboss | 1 | Exact |
| Motards de guerre | Warbikers | 1 | Exact |
| Trike Morkitu | Deffkilla Wartrike | 1 | Exact |
| Kopters d'la Mort | Deffkoptas | 1 | Exact on this source card |
| Motoch'nill' | Wartrakks | 1 | Exact |
| Kanonnière | Gunwagon | 1 | Exact |
| Mek | Mek | 0 | Source Outils de Gros Mek weapon profile conflicts with Mek's Toolz |
| Kommandos | Kommandos | 0 | Lance-rokettes has no matching selectable catalogue option |
| Nobz | Nobz | 0 | Kombi-rokette unmatched; Krazeuze Kustom has three catalogue parent candidates |
| Dred eud' la Mort | Deff Dread | 0 | Two Dread Klaws exceed the catalogue's Wargear 3 maximum of one |

## Exact new profile evidence

### Beastboss on Squigosaur

The source Beastboss model profile matches the catalogue model: M10, T9, Sv3+, W10, LD6+, OC3 and 5+ invulnerable save.

The two source `Kikoup’ à Bestiass` profiles are mapped only in this unit:
- Standard: melee A6, WS2+, S6, AP-2, D2, Cleave 1. It matches catalogue Beastchoppa - Standard.
- Hunter: melee A6, WS2+, S12, AP-2, D6, usable only against Monsters/Vehicles. It matches catalogue Beastchoppa - Hunter and the corresponding Hunter: Monster / Hunter: Vehicle keywords.

The source Mâchoires de Squigosaure profile (A3, WS3+, S7, AP-2, D3, Bonus Attacks and Anti-Monster/Vehicle 3+) matches Squigosaur's Jaws. The source Kalibr' also maps to Slugga. The resolved model therefore keeps one Beastchoppa, one Slugga and one Squigosaur's Jaws with no unresolved issues.

### Warboss Kombi-karbo

The two ALN Kombi-karbo modes are source-profile matched to the two catalogue Kombi-skorcha modes:
- Fling': 18", A2, BS5+, S4, AP0, D1, Rapid Fire 1 and Lethal Hits (non-Monster/Vehicle) matches Kombi-skorcha - Shoota.
- Karbonizeur: 12", A3, N/A, S5, AP0, D1, Blast 1 and Torrent matches Kombi-skorcha - Skorcha.

The named Pince énergetik' profile matches the Warboss Power Klaw option. The Warboss card now resolves. This same exact profile mapping also makes the Boss de Guerre selection on the earlier Kaos roster ready; Kaos therefore increases from 9/15 to **10/15**, with its unsupported enhancement still preserved as a note and not invented.

### Meganobz

The three-model source card lists Fling' kustom and Pince énergetik' on all three Meganobz.
- Fling' kustom - Ajusté matches Kustom Shoota - Aimed, including Rapid Fire 2 and Lethal Hits (non-Monster/Vehicle).
- Fling' kustom - Bout portant matches Kustom Shoota - Point Blank, including Close-quarters and Torrent.
- Pince énergetik' matches Power Klaw.

The pinned catalogue provides a legal `Kustom Shoota, Power Klaw` composite parent. All three source models therefore resolve to the legal Kustom Shoota + Power Klaw combination; the card is ready.

### Deff Dread

The source Pinces de dread count is two. The source Pince de dread melee profile (A5, WS3+, S12, AP-2, D3, Cleave 1) matches the pinned Dread Klaws profile exactly. The new plural source label is therefore mapped to Dread Klaws within the Deff Dread unit only.

The card remains blocked because the Deff Dread's catalogue Wargear 3 group permits **a maximum of one** Dread Klaws selection, while the source specifies two. No claw is dropped and no alternative parent is guessed.

## Remaining blockers

- **Mek:** the source Outils de Gros Mek profile has A3, WS3+, S4, AP0, D1; the candidate catalogue Mek's Toolz profile has the same attack count, skill, AP and damage but S5. This is a real profile mismatch, not a translation issue.
- **Kommandos:** the source Lance-rokettes profile has no matching selectable option under the pinned Kommandos entry. Other common weapons resolve, but no unsupported Rokkit option is fabricated.
- **Nobz:** Kombi-rokette has no matching selectable catalogue equipment option. Krazeuze Kustom matches three different catalogue parent entries, so the precise bearer/combination cannot be selected safely.
- **Deff Dread:** the Dread Klaws profile itself is exact, but two selections violate the catalogue's Wargear 3 max-one constraint.

## ROSZ export and downstream boundary

The complete 17-card Zinzi roster is rejected by `buildResolvedRosterArchiveFromResolution` because four selections remain blocked. A diagnostic partial ROSZ is generated only from the **13 verified ready selections**. The integration test reopens the archive and verifies:
- one ROS archive inside the ROSZ container;
- pinned Orks catalogue root ID `a55f-b7b3-6c65-a05f` and revision `10602`;
- exactly the 13 ready catalogue selections;
- no `cost` nodes, `pts` entries or roster point-total attributes.

This partial archive is not the complete Zinzi army. No manual YellowScribe import or Tabletop Simulator acceptance is claimed. No unit or roster costs are written to ROSZ.

## Status

Orks remains **In progress**. Zinzi adds a distinct eighth source fixture and 13/17 resolver-ready cards, but the four explicit blockers remain. The full faction and manual downstream acceptance remain incomplete.
