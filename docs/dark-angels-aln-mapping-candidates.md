# Dark Angels ALN mapping candidates

## Source roster

- Public list: [Dark Angels : Dark ange par Amalia](https://40k.armylistnetwork.com/liste-2102801-dark_ange.html)
- ALN author: Amalia
- Displayed card total: **1,965 points / 39 models**
- The source contains 12 visible card rows, including [2X] Intercessor Squad (5). The parser expands that marker into two separate records, giving **13 parsed card records**.
- The HTML snapshot and source attribution are recorded in tests/fixtures/ALN-SOURCES.md.

## Pinned catalogue inputs

- Chapter root: tests/fixtures/dark-angels-11e/Imperium - Dark Angels.cat
  - Parsed root name: Imperium - Adeptus Astartes - Dark Angels
  - Catalogue ID: 470a-6daa-9014-12df
- Shared entries: tests/fixtures/dark-angels-11e/Imperium - Space Marines shared subset.cat
- Game system: tests/fixtures/dark-angels-11e/Warhammer 40,000.gst
- Community source: wn-mitch/40kdc-data, release bsdata-v1.6.2, commit 3020ada1eab676da822502293880cc0828835bc8, CC BY 4.0.
- The Dark Angels chapter catalogue imports the shared Space Marines catalogue. Its own root links provide Lion El'Jonson, Azrael, Belial and Deathwing Knights; generic units resolve through the shared Space Marines root.
- The shared Space Marines fixture is a reduced working subset of approximately 742 KB, not the full upstream 4.77 MB catalogue. It contains the eleven roster roots and their recursively linked model and wargear dependencies. Its licence and provenance are documented in tests/fixtures/dark-angels-11e/ATTRIBUTION.md.

## Resolver outcome

**13 / 13 card records ready.**

All 13 ALN card records match the correct chapter or shared Space Marines catalogue entry, and the automatic resolver reports every card ready. The 39 models are accounted for in their expected model groups.

| Roster entries | Verified composition and equipment |
|---|---|
| Lion El'Jonson | Lion El'Jonson, Arma Luminis and Fealty |
| Two Intercessor Squads | Each: 1 Intercessor Sergeant + 4 Intercessors; Bolt Rifle, Bolt Pistol, Knives and Fists |
| Two Bladeguard Veteran Squads | Each: 1 Bladeguard Veteran Sergeant + 5 Bladeguard Veterans; Heavy Bolt Pistol and Master-crafted Power Sword |
| Azrael | Lion's Wrath, The Sword of Secrets and The Lion Helm |
| Bladeguard Ancient | Heavy Bolt Pistol and Relics of Battle |
| Apothecary | Absolvor Bolt Pistol, Reductor pistol and Servo-armature |
| Chaplain | Absolvor Bolt Pistol and Crozius Arcanum |
| Deathwing Knights | 1 Knight Master + 4 Deathwing Knights; Great weapon of the Unforgiven and Power weapon |
| Belial | Master-crafted storm bolter and The Sword of Silence |
| Hellblaster Squad | 1 Hellblaster Sergeant + 4 Hellblasters; Plasma Incinerator, Bolt Pistol and Ceramite Fists |
| Redemptor Dreadnought | Heavy onslaught gatling cannon, Storm Bolters, Onslaught gatling cannon, Icarus rocket pod and Redemptor fist |

The second Bladeguard squad carries an ALN enhancement label that the reduced catalogue does not resolve uniquely. The diagnostic remains an ambiguous_enhancement note, but does not block the card or omit its core model and equipment selections.

## ROSZ and validation boundary

- tests/dark-angels-catalogue.integration.test.js validates the source totals, 13-card expansion, Dark Angels chapter routing, 13/13 ready reports, and the serialized ROSZ archive.
- The ROSZ assertions reopen the ZIP, check the ROS document declaration and game-system identity, verify all 13 top-level unit selections and account for all 39 model selections.
- The integration assertions also inspect nested model composition and selected wargear for Intercessors, Bladeguard Veterans, Hellblasters, Deathwing Knights and the Redemptor Dreadnought.
- The full branch suite passed **285/285 tests, 0 failures**, including the complete Dark Angels ROSZ archive regression: [workflow run 51828412649](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51828412649). This run uses code commit `1c378ee858cf53352a321761cae1f254fd61ea58`; the later commits only update the faction report and matrix.
- The composite resolver now accepts a single complete composite bundle when its count solution is unique. It still rejects zero or multiple possible allocations; this is covered by a focused single-model regression and the Black Templars ambiguous Sword Brethren case.
- YellowScribe import and model generation in Tabletop Simulator have **not** been manually tested. The faction remains **In progress** until the five-unit manual acceptance batches are completed.
