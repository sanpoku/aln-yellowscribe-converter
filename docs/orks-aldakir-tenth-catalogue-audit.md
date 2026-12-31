# Orks tenth public roster: Aldakir

## Source and pinned catalogue

- Public ALN list: [Orks by Aldakir](https://40k.armylistnetwork.com/liste-1881676-ork.html)
- Source author: Aldakir; the public page displays a modification date of 8 September 2025.
- Page heading: **2,000 points**. Actual ALN footer: **1,840 points / 103 models / 18 unit rows**.
- Parser result: **18 separate card records / 103 models**.
- Archived source: `tests/fixtures/aln-orks-aldakir-1881676-v11.html`; provenance is recorded in `tests/fixtures/ALN-SOURCES.md`.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, release `bsdata-v1.6.2`, root `Xenos - Orks`, revision 10602.

The source totals are metadata only. They are never used as catalogue costs or written into ROSZ.

## Resolver outcome

**0 of 18 cards are ready.** The parser preserves the complete list, but none of the eighteen selections has a fully proven unit composition and equipment loadout against pinned catalogue revision 10602. No partial diagnostic ROSZ is generated because the resolver has zero eligible selections.

The exact routed candidates and blockers are:

| ALN card | Catalogue route | Outcome |
|---|---|---|
| Boss de Guerre | Warboss | Blocked: source model T5 versus catalogue T6; Arme kombinée, Kalibr' jumelé, Pince énergetik' and Squig d'attak' have no matching selectable model options. |
| Boss de Guerre en Méga-armure | Warboss in Mega Armour | Blocked: source T6 versus catalogue T7; Gros fling' and Enorm' Kikoup' are not proven selectable options. |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | Blocked: source T8/W8 versus catalogue T9/W10; Fuzi kikogn', Kikoup' de Dresseur and Mâchoires de Squigosaure remain unresolved. |
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | Blocked: the Kanon Shokk weapon profile conflicts with the named catalogue option; Grot Assistant has no selectable option. |
| Boyz (20) | Boyz | Blocked: Boss Nob W2 versus catalogue Nob W3; named Nob loadout has no unique model match; Gros fling' and generic melee row remain unresolved. |
| Boyz (10), Lance-rokettes | Boyz | Blocked: Boss Nob W2/W3 mismatch; Lance-rokettes profile conflicts with Rokkit Launcha; named Nob loadout unresolved. |
| Boyz (10), Kalibr'/Kikoup' | Boyz | Blocked: Boss Nob W2/W3 mismatch; named Nob loadout unresolved; Kikoup' has no selectable match. |
| Boyz Alpagueurs | Beast Snagga Boyz | Blocked: Nob Alpagueur has no unique catalogue model; Fuzi kikogn', Kikoup' and generic melee row are unresolved. |
| Kamion | Trukk | Blocked: Gros fling' conflicts with Dual Big Shoota; Roues kloutées conflicts with Spiked Ram; Boule kikass' has no selectable option. |
| Chokboyz | Stormboyz | Blocked: Boss Nob W2 versus catalogue Nob W3; Kikoup' conflicts with Choppas. |
| Kommandos | Kommandos | Blocked: Boss Nob W2/W3 mismatch; Krameur differs from Burna, Lance-rokettes has no selectable option, Kikoup' differs from Choppas, Bélié differs from Breacha Ram, and Kalibr' retains two possible parent paths. |
| Kram'Boyz | Burna Boyz | Blocked before loadout resolution: no Burna Boyz unit entry exists in the pinned catalogue. Explicit routing prevents fallback to Kommandos. |
| Pillards | Lootas | Blocked before loadout resolution: no Lootas unit entry exists in the pinned catalogue. Explicit routing prevents fallback to Kommandos. |
| Boyz sur Squigliers | Squighog Boyz | Blocked: source Squighog models T7 versus catalogue T6; named Nob equipment and other source rows are not fully assigned. |
| Boosta-Klasta Kustom | Kustom Boosta-blasta | Blocked before loadout resolution: no selectable unit entry exists in pinned Orks.cat. |
| Brikojets Mégach'nillés | Megatrakk Scrapjet | Blocked before loadout resolution: no selectable unit entry exists in pinned Orks.cat. |
| Dragsta Shokk | Shokkjump Dragsta | Blocked before loadout resolution: no selectable unit entry exists in pinned Orks.cat. |
| Blitza-Bomba | Blitza-bommer | Unit/root routes correctly; Coque blindée maps to Armoured Impact and Gros fling' to Big shoota, but Super fling' jumelé has A4 against the catalogue Dual Supa-shoota's A8. The card remains blocked. |

## Strict routing for legacy or unavailable datasheets

The source uses several legacy unit names for which the current pinned Orks catalogue has no selectable datasheet. The alias routes are explicit and fail closed:

- `Kram'Boyz → Burna Boyz`: the expected Burna Boyz target is absent; the resolver does not substitute Kommandos.
- `Pillards → Lootas`: Lootas is absent; the resolver does not substitute Kommandos.
- `Boosta-Klasta Kustom → Kustom Boosta-blasta`: no root entry.
- `Brikojets Mégach'nillés → Megatrakk Scrapjet`: no root entry.
- `Dragsta Shokk → Shokkjump Dragsta`: no root entry.

This uses the strict explicit-unit-alias safeguard added with PR #32. A missing configured target stops resolution instead of allowing a profile-based fallback to silently choose a different unit.

## Exact Blitza-bommer profile evidence

The source Blitza-Bomba has no published ALN model statline, so no profile is invented. Its root routes to the pinned `Blitza-bommer` entry. The weapon comparisons are:

| ALN source item | Catalogue option | Evidence | Result |
|---|---|---|---|
| Coque blindée | Armoured Impact | A3 / WS4+ / S6 / AP0 / D1 | Exact |
| Gros fling' | Big shoota | A3 / BS5+ / S5 / AP0 / D1 | Numeric profile exact |
| Super fling' jumelé | Dual Supa-shoota | ALN A4; catalogue A8, both BS5+ / S6 / AP-1 / D1 | Conflict; card blocked |

The card does not become ready merely because the root and two weapon rows match.

## ROSZ export boundary

The full 18-card roster is rejected by `buildResolvedRosterArchiveFromResolution`. Since **zero selections are ready**, there is no eligible partial diagnostic ROSZ to generate. The 1,840-point footer is source metadata only and is not serialized. No manual YellowScribe import or Tabletop Simulator acceptance is claimed.

## Validation

- Converter suite: [workflow #52964880440](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52964880440), **553 passed / 0 failed / 0 skipped**.
- Independent faction catalogue audit: [workflow #52964880436](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52964880436), **success**.
- Both workflows passed on the current PR #37 head `73ddab61180688fabecf8bd4f7b3038c4c42d500`. The latest code/test change is commit `caa682e55d62e182113fb18ff67413fddb371ad5`; subsequent commits synchronize documentation and the PR description.
- PR [#37](https://github.com/sanpoku/aln-yellowscribe-converter/pull/37) is an open draft stacked on PR #36's `codex/orks-tof72-ninth-source` branch. Merge order remains **PR #32 → PR #34 → PR #36 → PR #37**.
- No merge to `main`, production deployment or manual YellowScribe/TTS acceptance has occurred.

Orks remains **In progress**. This tenth source adds four vehicle data-sheet candidates and two legacy infantry families, but the current pinned catalogue blocks their complete export. Keep the 18 Aldakir cards blocked until authoritative source or catalogue evidence changes the specific conflicts above.
