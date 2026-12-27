# Chaos Titanicus Traitoris ALN mapping candidates

## Source roster

- Public list: [`Chaos Space Marines : Apo Besak 2026`](https://40k.armylistnetwork.com/liste-2036105-apo_besak_2026.html), by BlackLegion25.
- The page was captured on 27 December 2026 and says it was modified on 29 June; the page does not display the year.
- The roster title advertises **7,500 points** across 47 units and 196 models. It is a mixed list: the source identifies 5,760 points of Chaos Space Marines, 390 points of Thousand Sons, 250 points of Death Guard and 1,100 points of [FW] Titan Legions.
- The isolated Titan card is **one [FW] Warhound Titan at 1,100 points**, with the faction keyword **Titanicus Traitoris**.
- Its ALN equipment is Warhound plasma blastgun (Standard and Surcharge profiles), Warhound turbo-laser destructor and Warhound feet.
- The full source HTML is retained in `tests/fixtures/aln-chaos-titanicus-blacklegion25-v11.html`; its ALN attribution and source notice are in `tests/fixtures/ALN-SOURCES.md`.

## Routing correction

The source uses the unit-level faction keyword `Titanicus Traitoris`, not the complete catalogue title `Chaos Titanicus Traitoris`. The source registry previously lacked that exact alias, so the unit could not be routed unambiguously to its own root in a mixed army.

The registry now explicitly maps `Titanicus Traitoris` to `chaos-titanicus`. The faction-scoped resolver aliases map `[FW] Warhound Titan` to `Chaos Warhound Titan` for both unit and model matching, and preserve the two plasma blastgun firing profiles.

## Pinned catalogue inputs

- Force root: `tests/fixtures/chaos-titanicus-11e/Chaos - Titanicus Traitoris.cat`
  - Catalogue name: `Chaos - Titanicus Traitoris`
  - Catalogue ID: `880c-c7e-4a43-a0c1`
  - Revision: `10602`
- Shared Titan equipment library: `tests/fixtures/adeptus-titanicus-11e/Library - Titans.cat`.
- Game system: `tests/fixtures/adeptus-titanicus-11e/Warhammer 40,000.gst`
  - Game-system ID: `sys-352e-adc2-7639-d610`
- The root, shared library and game system come from `wn-mitch/40kdc-data`, release `bsdata-v1.6.2`, source commit `3020ada1eab676da822502293880cc0828835bc8`. Root and shared library attribution is recorded in `tests/fixtures/chaos-titanicus-11e/ATTRIBUTION.md`.

## Resolver and export result

**1 of 1 isolated Titan card resolves** through the mixed-faction resolver.

The regression `tests/chaos-titanicus-catalogue.integration.test.js` verifies that:

- The ALN keyword is routed by `unit_keyword` to the `chaos-titanicus` root, even though the source list header is Chaos Space Marines.
- The top-level catalogue selection is `Chaos Warhound Titan`, not the similarly named Imperial Warhound entry.
- The selected Chaos root ID and revision, shared game-system ID and single 1,100-point card are preserved in a generated ROSZ archive.

The test filters the Titan card from the mixed 7,500-point source before resolving it. It does **not** claim that the other Chaos Space Marines, Thousand Sons or Death Guard cards in that source roster are ready.

## Validation boundary

This source validates one Chaos Warhound configuration and the Titanicus Traitoris unit-keyword route. It does not cover every Chaos Titan, its optional weapon combinations, other Titanicus Traitoris models or mixed-army end-to-end export. Manual YellowScribe import and Tabletop Simulator model generation remain part of the final acceptance campaign.

The test confirms that the ALN card's 1,100-point value is retained in the ROSZ. The shared resolver does not yet independently reconcile every ALN point value against a calculated catalogue total; a matching exported value is not proof of a separate points audit.

Chaos Titanicus Traitoris therefore remains **In progress** in the faction matrix.
