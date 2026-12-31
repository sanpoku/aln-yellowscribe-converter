# Orks seventh public roster: AVOIR

## Source and pinned catalogue

- Public ALN list: [Orks : 2000 V11 ork](https://40k.armylistnetwork.com/liste-2022892-2000_v11_ork.html)
- Author shown by the page: AVOIR; the page displays a modification date of 27 July.
- Source footer: **2,000 points / 94 models / 13 ALN units**.
- Parser result: **18 card records / 94 models**. The additional rows are separately rendered attached leaders/support characters; they are retained as individual cards rather than collapsed into their parent unit.
- Archived source: `tests/fixtures/aln-orks-avoir-2022892-v11.html`; provenance and the source page's CC BY-NC-SA 3.0 notice are recorded in `tests/fixtures/ALN-SOURCES.md`.
- Catalogue: pinned `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`, from the same `bsdata-v1.6.2` revision used by the earlier Orks roster audits.

## Resolver outcome

**0 of 18 cards are fully ready.** The parser succeeds and preserves all 18 source cards, but the current catalogue evidence does not justify a complete model-and-equipment mapping for any card. The resolver returns no eligible selections for a partial diagnostic ROSZ; the complete roster remains blocked.

The four source names without a unique top-level catalogue entry are:

- `Chariot d'guerre`
- `Kariol' Kitu`
- `Médiko`
- `Pillards`

The `Pillards` alias points to `Lootas`, but the pinned Orks catalogue has no `Lootas` entry. The shared resolver now treats a configured unit alias as an explicit route: when its target is absent, it stops instead of falling back to a different unit whose model characteristics happen to look similar. In particular, it does not silently substitute `Kommandos`.

`Boyz Alpagueurs` now has an exact top-level route to `Beast Snagga Boyz`, but that route is only the start of validation; the card remains blocked until its model composition and every piece of equipment are proven.

## Verified blockers

| Source card or group | Evidence retained by the regression suite | Result |
|---|---|---|
| Three `Boyz` cards | ALN `Boss Nob` has W2; the selectable catalogue `Nob` has W3. | All three remain blocked. |
| `Ghazghkull Thraka` | ALN T6 / W10 versus catalogue T10 / W16. | Blocked by model statline conflict. |
| `Boss Dresseur` | ALN T5 versus catalogue Beastboss T6. | Blocked by model statline conflict. |
| `Gretchins avec Fouettard` | ALN Gretchin SV 7+ / OC2 versus catalogue SV 6+ / OC1; the Fouettard has no unique selectable model in this unit's composition. | Blocked. |
| `Mek` | `Méga kalibr' kustom` differs from `Kustom Mega-Slugga` in attacks, hit roll and damage; `Klé à molett’` has source S4 versus catalogue Mek's Toolz S5. | Both named candidates remain profile-checked and blocked. |
| `Gros Mek avec Kanon Shokk` | The source `Kanon Shokk` profile conflicts with the similarly named catalogue option. | Blocked; alias does not override the profile conflict. |
| `Kamion` | `Gros fling'`, `Roues kloutées` and `Boule kikass'` do not form a verified exact catalogue loadout. | Blocked. |
| `Dred eud' la Mort` | `Pince de dread` has A4 versus catalogue `Dread Klaws` A5; `Pieds kikraz’` has no directly selectable option on this Deff Dread; `Karbonizeur` remains unresolved. | Blocked. |
| `Kopters d'la Mort` | `Rokettes de kopter` and `Lames kitourn'` have profile conflicts; `Kalibr'` is ambiguous between two catalogue parent bundles. | Blocked. |
| `Pillards`, `Médiko`, `Kariol' Kitu`, `Chariot d'guerre` | No valid unique top-level entry is present in the pinned catalogue; explicit alias routes do not permit profile-based substitution. | Blocked before loadout resolution. |

The full assertions also retain the six-model Meganobz and Mega-armoured Mek equipment cases, and verify that no source card becomes ready merely because an alias identifies a likely catalogue name. See `tests/orks-avoir-seventh-parser.integration.test.js` and `tests/orks-avoir-seventh-resolver.integration.test.js`.

## Safety and verification

- The source total of 2,000 points is parser metadata only; unit and roster points are not serialized into ROSZ.
- No complete roster archive or partial diagnostic ROSZ was generated from this fixture because **zero selections are eligible**.
- Converter workflow [#52947043825](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52947043825) passed **539/539 tests, 0 failures and 0 skipped** on code commit [`6188b8d`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/6188b8d2825357deec9214984c6e479f343c4b7a).
- Independent faction catalogue audit [#52947043838](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52947043838) succeeded on the same commit.
- PR [#32](https://github.com/sanpoku/aln-yellowscribe-converter/pull/32) was merged by `sanpoku` on 31 December 2026 at 10:29 UTC into `feat/all-factions-resolution-v2` (merge commit `65d4bfb8fe23daaf4cb30b5d4728abd53a721da6`). This was not a merge to `main`; no production deployment or YellowScribe/TTS manual acceptance is claimed.

Orks remains **In progress**. This seventh source expands tested parser and resolver coverage; it does not establish full-faction support. Keep the 18 AVOIR cards blocked until authoritative source or catalogue evidence resolves their specific conflicts.
