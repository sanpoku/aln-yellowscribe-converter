# Chaos Knights ALN mapping candidates

## Source and catalogue provenance

The regression fixture is based on the public ALN list [Chaos Knights : CK 5.0](https://40k.armylistnetwork.com/liste-2109308-ck_5_0.html), published by Garvil. The archived table is `tests/fixtures/aln-chaos-knights-ck5-0.html`; its URL, author and ALN site-wide CC BY-NC-SA 3.0 notice are recorded in `tests/fixtures/ALN-SOURCES.md`.

The pinned catalogue pack is from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), source commit `3020ada1eab676da822502293880cc0828835bc8`: the Chaos Knights root and library are stored in `tests/fixtures/chaos-knights-11e/`. The Chaos Daemons root, library and matching Warhammer 40,000 game-system fixture are reused from `tests/fixtures/chaos-daemons-11e/`. Catalogue attribution is recorded in both fixture directories.

## Roster parsing and multi-faction routing

The public page title advertises a 2,000-point list, but the explicit card costs and footer total are **1,990 points**. The fixture therefore preserves **1,990 points / 11 card records / 13 models** rather than copying the title as a total.

Ten card records / 1,945 points carry the faction keyword `Chevaliers du Chaos`; one three-model Nurglings card / 45 points carries `Legiones Daemonica`. The multi-faction resolver routes these records into two separate root catalogues and returns two forces in one roster. No list-wide Chaos default is used to absorb the allied Daemons unit into Chaos Knights.

Repeated cards remain distinct: two War Dog Huntsmen, three War Dog Karnivores and three War Dog Stalkers. The test verifies both the faction split and the 11-card / 13-model totals.

## Initial French-to-catalogue mappings

The faction-scoped defaults in `faction-aliases.js` currently map:

| ALN unit | Catalogue unit |
|---|---|
| Chevalier Cerastus Castigateur du Chaos | Chaos Cerastus Knight Castigator |
| Chevalier Pillard | Knight Despoiler |
| Dogue Chasseur | War Dog Huntsman |
| Dogue Karnivore | War Dog Karnivore |
| Dogue Rabatteur | War Dog Stalker |

Equipment mappings confirmed through the pinned catalogue include Daemonbreath meltagun, Daemonbreath spear, Reaper chaintalon, Havoc multi-launcher, Slaughterclaw, Avenger chaincannon, Despoiler gatling cannon, Heavy darkflamer, Ruinspear rocket pod and Titanic feet. Reaper chaintalon and Tempest warblade retain their separate Strike and Sweep profiles.

## Exact repeated composite wargear allocation

The Knight Despoiler is equipped with two Despoiler gatling cannons and two Heavy darkflamers. The pinned catalogue exposes the same composite parent choice in two distinct selection groups, Wargear 3 and Wargear 4. Each group has an exact minimum and maximum of one parent selection, and each composite parent links one copy of both weapons.

The resolver now distributes an ALN equipment quantity across distinct groups only when all of the following are true: the requested quantity equals the number of candidate groups, each group independently requires exactly one selection, there is exactly one candidate path per group, and the parent bundle identity is the same. It then expands the selected parent so the companion weapon remains attached to the same composite choice. If any of those constraints is absent or ambiguous, the original fail-closed behavior remains.

The real CK 5.0 integration test verifies that the Despoiler receives two copies of each linked weapon and becomes ready. A separate synthetic regression test locks the generic allocation rule and verifies that the two companion selections are inferred in their own parent groups.

## Resolver outcome and notes

All **11/11** records match and are ready against their own catalogue roots:

- Chaos Knights: 10/10 ready, including the Castigator, Despoiler, two Huntsmen, three Karnivores and three Stalkers.
- Chaos Daemons: the three-model Nurglings card is 1/1 ready.
- The roster returns two separate force roots and remains at its measured 1,990-point total.

Two enhancements remain as visible, non-blocking ALN notes because no matching selection is exposed in the pinned catalogue: `[Lance Infernale] Chevalier Diabolus` on the Castigator and `[Lance Infernale] Aspect Bestial` on the Despoiler. They are not represented as fabricated catalogue selections.

## Mixed-faction ROSZ serialization

The 1,990-point CK 5.0 roster contains **11/11 ready selections** across two faction roots: ten Chaos Knights and one allied three-model Nurglings unit. The production multi-faction resolver returns two force groups, and the ROSZ integration now serializes both into one archive without merging their catalogue identities.

The integration test reopens the archive and verifies two independent force elements:
- Chaos Knights root: catalogue ID `46d8-abc8-ef3a-9f85`, revision 10602, ten ready Knight selections.
- Chaos Daemons root: catalogue ID `d265-877b-e03d-30ca`, revision 10602, one Nurglings selection.

The shared Warhammer 40,000 game-system ID remains the same across both forces. All 11 records remain fully resolved; this is a complete mixed-faction ROSZ regression, not a partial diagnostic export.

## Additional CSM ally regression

The Fandolita Chaos Space Marines roster also includes one allied War Dog Brigand. Its new partial-ROSZ regression exercises the same Chaos Knights root alongside the Chaos Space Marines root: the diagnostic archive retains the Brigand as a separate Knights force while three ready CSM selections remain in their own force. Eleven other CSM source cards remain blocked, so the complete 15-card list is correctly rejected.

This complements the fully ready CK 5.0 / Nurglings integration above: the same Chaos Knights root has now been checked in both a complete mixed roster and a partial mixed roster, with the other faction changing from Chaos Daemons to Chaos Space Marines.

## Validation status

The mixed-faction integration is covered by `tests/chaos-knights-mixed-catalogue.integration.test.js`; the generic repeated-group allocation is covered by `tests/catalogue-pipeline.test.js`. The full branch workflow passed on test commit `3ab4bf41ba1abe577862f63c6a459c54ab8f8ca8`: **323 tests passed, 0 failed** ([GitHub Actions #51873363482](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51873363482)).

Chaos Knights remains **In progress**. This list validates one mixed roster and its tested equipment paths; it is not exhaustive coverage of every Chaos Knights unit and option. Final YellowScribe and Tabletop Simulator acceptance remains deferred until all faction mappings are technically complete.
