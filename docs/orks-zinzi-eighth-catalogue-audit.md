# Orks eighth public roster: Zinzi

## Source and pinned catalogue

- Public ALN list: [Les Orks en V11](https://40k.armylistnetwork.com/liste-2095216-les_orks_en_v11.html)
- Source author: Zinzi; the page displays a modification date of 9 November.
- Source footer: **2,000 points / 54 models / 14 ALN unit rows**.
- Parser result: **17 separate card records / 54 models**. Attached leaders and support characters remain separate cards in the parsed list.
- Archived source: `tests/fixtures/aln-orks-zinzi-2095216-v11.html`; URL, author and source notice are recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

## Resolver outcome

**14 of 17 cards are fully ready; three remain blocked.** This is a fixture-specific result, not a declaration that the Orks faction is complete.

| ALN card | Catalogue route | Result |
|---|---|---|
| Ghazghkull Thraka | Ghazghkull Thraka | Ready |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | Ready; both Kikoup’ à Bestiass modes match Beastchoppa profiles |
| Mek | Mek | Blocked: Outils de Gros Mek is S4 versus catalogue Mek's Toolz S5 |
| Mekadakka de gros mek | Mek Gun / catalogue route | Ready |
| Boyz Alpagueurs | Beast Snagga Boyz | Ready after complete composition/loadout resolution |
| Chokboyz | Stormboyz | Ready |
| Kommandos | Kommandos | Ready: both Lance-rokettes firing modes match the pinned Rokkit launcha Blasta/Busta profiles |
| Méganobz | Meganobz | Ready; Fling' kustom two-mode profiles match Kustom Shoota, Pince énergetik' matches Power Klaw |
| Nobz | Nobz | Blocked: Kombi-rokette has no proven selectable option and Krazeuze Kustom has ambiguous composite parents |
| Boss de Guerre | Warboss | Ready; Kombi-karbo's two modes match Kombi-skorcha |
| Groboss | Warboss / catalogue route | Ready |
| Motards de guerre | Warbikers | Ready |
| Trike Morkitu | Deffkilla Wartrike | Ready |
| Kopters d'la Mort | Deffkoptas | Ready |
| Motoch'nill' | Warbikers / catalogue route | Ready |
| Dred eud' la Mort | Deff Dread | Blocked: two Pinces de dread exceed the one-choice Wargear 3 group |
| Kanonnière | Mek Gun | Ready |

The complete exact ready set and blocked set are fixed by `tests/orks-zinzi-eighth-resolver.integration.test.js`. The parser regression `tests/orks-zinzi-eighth-parser.integration.test.js` locks the 2,000-point / 54-model / 14-row source footer and all 17 separately rendered card records.

## Profile-verified aliases

### Kommandos / Kommandos

The source has two `Lance-rokettes` firing modes: Kiklat' and Kikass. Their numeric characteristics match the pinned catalogue Rokkit launcha Blasta and Busta modes. The previous false blocker came from an unrelated faction-wide `Lance-rokettes Kikass` profile alias, whose normalized key collided with the genuine raw source profile `Lance-rokettes - Kikass`. `buildEquipmentProfilesByName` now preserves an existing raw ALN profile when an unrequested alias would overwrite that key. The selected Kommandos `Lance-rokettes` alias can therefore compare both source modes and the complete card resolves ready.
### Boss Dresseur / Beastboss on Squigosaur

The source `Kikoup’ à Bestiass - Standard` profile is A6 / WS2+ / S6 / AP-2 / D2, matching the catalogue Beastchoppa Standard profile. The source `Kikoup’ à Bestiass - Chasseur` is A6 / WS2+ / S12 / AP-2 / D6, matching the catalogue Beastchoppa Hunter profile. The source's melee restriction for Monster/Vehicle targets is consistent with the Hunter profile. The root's composite choice also supplies the matching Slugga and Squigosaur's Jaws; the resolved selection is ready only after the whole bundle is validated.

### Boss de Guerre / Warboss

The source `Kombi-karbo` has two firing modes:
- Fling': A2 / BS5+ / S4 / AP0 / D1, Rapid Fire 1 and Lethal Hits.
- Karbonizeur: A3 / Torrent / S5 / AP0 / D1, Blast 1.

Those numeric profiles and keywords match the catalogue Kombi-skorcha Shoota and Skorcha profiles. The source `Pince énergetik'` also matches Power Klaw. The resolver now marks the card ready because its equipment is fully represented; this is a source/profile-verified mapping, not a name-only alias.

The same profile-checked unit alias also resolves Kaos's Boss de Guerre card, moving that roster from **9/15 to 10/15**. Kaos's separate `[Brigade Taktik'] Kommandant Kitu` enhancement remains unsupported and is preserved as a note rather than fabricated as a catalogue selection.

### Méganobz / Meganobz

The three-model source card uses `Fling' kustom` in two modes:
- Ajusté: A4 / BS5+ / S4 / AP0 / D1, Rapid Fire 2 and Lethal Hits.
- Bout portant: D3+3 / Torrent / S4 / AP0 / D1.

These match the Kustom Shoota Aimed and Point Blank profiles respectively. `Pince énergetik'` matches the catalogue Power Klaw profile (A3 / WS3+ / S10 / AP-2 / D2). The validated composite is Kustom Shoota plus Power Klaw for each of the three Meganobz.

The alias is not accepted on name alone. Gabou51's similarly named Fling' kustom source profile remains blocked because it does not carry the matching Kustom Shoota profile keywords/modes; the corresponding integration assertion keeps the Gabou51 card unresolved.

## Remaining blockers

### Mek

ALN `Outils de Gros Mek`: A3 / WS3+ / S4 / AP0 / D1. Catalogue `Mek's Toolz`: A3 / WS3+ / S5 / AP0 / D1. Strength differs, so no complete loadout mapping is accepted.


### Nobz

The source `Kombi-rokette` profiles resemble the catalogue Kombi-rokkit weapon, but the available Nobz composite option is tied to a Kustom Krumpa bundle that does not prove the source card's complete weapon assignment. `Krazeuze Kustom` has three possible catalogue parent bundles. The resolver does not pick one arbitrarily.

### Deff Dread

The source `Pince de dread` profile (A5 / WS3+ / S12 / AP-2 / D3, Cleave 1) matches the catalogue Dread Klaws profile. However, the source records **two** Pinces de dread, while the candidate Wargear 3 group allows **one** selection. The card remains blocked on the catalogue maximum; the alias does not waive the group constraint.

## Point-free partial ROSZ validation

The full 17-card roster is rejected by `buildResolvedRosterArchiveFromResolution` because three cards remain blocked. The integration test builds a diagnostic partial archive from only the 14 verified `resolvedUnits`, reopens it with JSZip, parses the embedded ROS document with Cheerio, and checks:
- one embedded `.ros` document and the pinned Orks catalogue ID/revision;
- exactly the 14 selections corresponding to ready resolver reports;
- no `<cost>` nodes, `name="pts"` attributes or roster point totals.

The source's 2,000-point footer is parser metadata only and is never serialized into ROSZ costs. This partial archive is not the complete Zinzi army. No manual YellowScribe import or Tabletop Simulator acceptance is claimed.

## Validation

- Converter suite: [workflow #52949849607](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52949849607), **544 passed / 0 failed / 0 skipped**.
- Independent faction catalogue audit: [workflow #52949849650](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52949849650), **success**.
- Both workflows passed on code/test commit `6e0b6ed87aecf84764e454206ee292a7c0990ab8`. Later branch commits synchronize documentation and source attribution only.
- PR [#34](https://github.com/sanpoku/aln-yellowscribe-converter/pull/34) is an open draft stacked on PR #32's branch. No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. The eighth source raises parser/resolver coverage to eight independent public rosters; it does not complete faction-wide coverage.


## Follow-up resolver validation

On the shared PR #45 head, the normalized-key collision guard also unlocks this source's Kommandos card: the two ALN Rokkit modes are preserved as raw source profiles and now match the pinned Rokkit launcha options. Zinzi therefore advances from **13/17 to 14/17 ready**; Mek, Nobz and Deff Dread remain blocked for their previously documented Strength, parent-ambiguity and Wargear 3 constraint issues. The updated integration suite passed in converter workflow [#53143646535](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646535), **582/582 tests**, and independent catalogue audit [#53143646531](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53143646531) succeeded on commit `7632cbe6801e7c88cc0b5c7fdfab4f6847dd2332`.
