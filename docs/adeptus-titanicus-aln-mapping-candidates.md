# Adeptus Titanicus ALN mapping candidates

## Source roster

- Public list: [`[FW] Titan Legions : Test`](https://40k.armylistnetwork.com/liste-2001070-test.html), by Jas_Main.
- The page was captured on 27 December 2026 and says it was modified on 19 April; the page does not display the year.
- The page title advertises **10,000 points**, but the two explicit card costs and footer measure **4,600 points / 2 models / 2 units**.
- The parser retains the measured source total rather than trusting the title: one Warhound Titan at 1,100 points and one Warlord Titan at 3,500 points.
- The source HTML fragment and licence attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue inputs

- Force root: `tests/fixtures/adeptus-titanicus-11e/Imperium - Adeptus Titanicus.cat`
  - Catalogue name: `Imperium - Adeptus Titanicus`
  - Catalogue ID: `bdc0-c0d-72d7-87e2`
  - Revision: `10602`
- Linked equipment library: `tests/fixtures/adeptus-titanicus-11e/Library - Titans.cat`.
- Game system: `tests/fixtures/adeptus-titanicus-11e/Warhammer 40,000.gst`
  - Game-system ID: `sys-352e-adc2-7639-d610`
  - Revision: `10602`
- All three files are pinned to `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`, under CC BY 4.0. The fixture retains the Titan root, its linked Titan equipment library and the matching game system; provenance and licence details are in `tests/fixtures/adeptus-titanicus-11e/ATTRIBUTION.md`.

## Resolver outcome

**2 of 2 card records are ready** for this source roster.

| ALN card | Catalogue entry | Source points | Resolved equipment |
|---|---|---:|---|
| `[FW] Warhound Titan` | `Warhound Titan` | 1,100 | Warhound plasma blastgun (standard and surcharge profiles), Warhound vulcan mega-bolter, Warhound feet |
| `[FW] Warlord Titan` | `Warlord Titan` | 3,500 | Two Apocalypse launchers, two Ardex-defensor lascannons, two Ardex-defensor maulers, Macro gatling blaster, Warlord feet |

The faction-scoped aliases map the two French ALN card labels to the catalogue model names. The Warhound plasma blastgun alias explicitly retains both source weapon modes so the model cannot match by only one incomplete profile.

## ROSZ export validation

The integration test `tests/adeptus-titanicus-catalogue.integration.test.js` validates the complete two-card export, not a hand-built partial archive:

- Both ALN cards resolve without blockers and are included in one ROSZ archive.
- The embedded ROS roster uses the pinned Adeptus Titanicus root catalogue ID and revision, and the matching Warhammer 40,000 game-system ID.
- The two top-level selections are exactly Warhound Titan and Warlord Titan.
- ALN source metadata records 1,100 and 3,500 points (4,600 total); these values are not serialized into the ROSZ, which contains no point-cost nodes.

The source title's 10,000-point target is intentionally not substituted for the measured 4,600-point card/footer total.

## Validation boundary

This is one source list with two positively validated Titan entries. It does not cover every Adeptus Titanicus unit, optional weapon package, detachment or mixed-faction interaction, and it does not establish support for Chaos Titanicus Traitoris. Manual YellowScribe import and Tabletop Simulator model generation remain part of the final acceptance campaign.

The ROSZ serializer omits all roster- and unit-level point costs. This integration test validates the two model selections and their catalogue metadata; ALN point values remain separate source metadata and are not exported or recalculated by the serializer.

Adeptus Titanicus therefore remains **In progress** in the faction matrix until its broader catalogue and ALN option coverage is accounted for.
