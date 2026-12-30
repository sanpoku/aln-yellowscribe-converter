# Adeptus Mechanicus ALN mapping candidates

## Scope and source provenance

This report records one public Adeptus Mechanicus V11 roster and measures it against the pinned 11th-edition catalogue pack. It is evidence for this list only, not a declaration that all Adeptus Mechanicus units and options are covered.

- ALN list: [Admech 2000 Thulia v11 by Ebarse](https://40k.armylistnetwork.com/liste-2067370-admech_2000_thulia_v11.html).
- Author shown on the source page: Ebarse.
- Archived parser input: `tests/fixtures/aln-admech-ebarse-v11.html`.
- Source URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`. The archived input preserves the list content used by the parser tests; no separate ALN licence assertion is made in this report.
- Catalogue source: [40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to commit `3020ada1eab676da822502293880cc0828835bc8` (`bsdata-v1.6.2`), CC BY 4.0, attributed to Alpaca Software and 40kdc community contributors.
- Root: `Imperium - Adeptus Mechanicus`, catalogue ID `77b9-2f66-3f9b-5cf3`, revision `10602`.
- Linked libraries: `Imperium - Adeptus Mechanicus Library` (ID `cc02-17c0-408c-a028`), `Library - Titans` (ID `7481-280e-b55e-7867`), `Imperium - Agents of the Imperium Library` (ID `f3d4-14d4-99b2-bd9e`), and `Imperium - Imperial Knights - Library` (ID `1b6d-dc06-5db9-c7d1`).
- The game-system fixture is the matching `Warhammer 40,000.gst` from the same pinned revision.

The source roster totals **2,000 points**, **15 separate ALN cards**, and **60 models**. The two `Rangers Skitarii` cards remain independent selections. The list also contains two `Meneur` cards (Tech-Priest Manipulus) and two `Appui` cards (Technoarcheologist and Cybernetica Datasmith); those role labels are preserved by the parser.

## Verified resolver outcome

**14/15 selections ready.** Every selection routes to the Adeptus Mechanicus catalogue; fourteen also pass model, equipment and catalogue-constraint validation. The only blocked selection is Kataphron Destroyers.

| ALN card | Catalogue route | Resolver result |
|---|---|---|
| Thulia Ghuld | Thulia Ghuld | Ready |
| Patrouilleurs Skitarii (10) | Skitarii Vanguard | Ready |
| Rangers Skitarii (10), first card | Skitarii Rangers | Ready |
| Appui : Technoarchéologue | Technoarcheologist | Ready |
| Rangers Skitarii (10), second card | Skitarii Rangers | Ready |
| Brècheurs Kataphron (6) | Kataphron Breachers | Ready |
| Meneur : Technoprêtre Manipulus | Tech-Priest Manipulus | Ready; Martial Signatum Amplificator imported |
| Destructeurs Kataphron (6) | Kataphron Destroyers | Blocked: mutually exclusive Wargear 2 choices |
| Meneur : Technoprêtre Manipulus | Tech-Priest Manipulus | Ready |
| Infiltrateurs Sicariens (5) | Sicarian Infiltrators | Ready |
| Désintégrateur Skorpius | Skorpius Disintegrator | Ready |
| Ferro-échassiers Ballistarii (2) | Ironstrider Ballistarii | Ready |
| Onagre des Dunes | Onager Dunecrawler | Ready |
| Robots Kastelan (4) | Kastelan Robots | Ready |
| Appui : Compilateur Cybernétique | Cybernetica Datasmith | Ready; Necromechanic imported |

## Faction-scoped unit and model aliases

The source's French unit labels are mapped only within the normalized `Imperium - Adeptus Mechanicus` root:

| ALN unit label | Catalogue unit |
|---|---|
| Patrouilleurs Skitarii | Skitarii Vanguard |
| Rangers Skitarii | Skitarii Rangers |
| Technoarchéologue | Technoarcheologist |
| Brècheurs Kataphron | Kataphron Breachers |
| Technoprêtre Manipulus | Tech-Priest Manipulus |
| Destructeurs Kataphron | Kataphron Destroyers |
| Désintégrateur Skorpius | Skorpius Disintegrator |
| Ferro-échassiers Ballistarii | Ironstrider Ballistarii |
| Onagre des Dunes | Onager Dunecrawler |
| Robots Kastelan | Kastelan Robots |
| Compilateur Cybernétique | Cybernetica Datasmith |

Model aliases select the corresponding singular catalogue model entries, including `Skitarii Vanguard`, `Skitarii Ranger`, `Skitarii Vanguard Alpha`, `Skitarii Ranger Alpha`, `Kataphron Breacher`, `Kataphron Destroyer`, `Ironstrider Ballistarii`, `Kastelan Robot`, and the matching character models. The source labels `Vanguard Alpha` and `Ranger Alpha` are explicitly resolved to their respective catalogue Alpha models; they are not collapsed into ordinary infantry.

## Equipment aliases and allocation evidence

All equipment translations are scoped to their source unit rather than added as global strings.

| ALN unit | Verified ALN equipment labels | Pinned catalogue options |
|---|---|---|
| Thulia Ghuld | Résonateur à conversion de classe Jericho; Bâton de la forge Guerrière | Jericho-class conversion resonator; Rod of the War Forge |
| Patrouilleurs Skitarii | Carabine à radium; Arquebuse Transuranique; Electrofusil; Tromblon à Plasma; Arme de corps à corps | Radium carbine; Transuranic arquebus; Arc rifle; Plasma caliver; Close combat weapon |
| Rangers Skitarii | Fusil Galvanique; Arquebuse Transuranique; Electrofusil; Tromblon à Plasma; Arme de corps à corps; Omnispex; Pistolet du Mechanicus; Arme de mêlée d'Alpha | Galvanic rifle; Transuranic arquebus; Arc rifle; Plasma caliver; Close combat weapon; Omnispex; Mechanicus pistol; Alpha combat weapon |
| Technoarchéologue | Pistolet du Mechanicus; Servo-pince à électrode | Mechanicus pistol; Servo-arc claw |
| Brècheurs Kataphron | Electrofusil lourd; Pince hydraulique | Heavy arc rifle; Hydraulic claw |
| Technoprêtre Manipulus | Lance Magnarail; Bâton de l'Omnimessie | Magnarail lance; Omnissian staff |
| Destructeurs Kataphron | Eclateur à phosphore; Couleuvrine à plasma; Lance-flammes Cognis; Arme de corps à corps | Phosphor blaster; Kataphron plasma culverin; Cognis flamer; Close combat weapon |
| Désintégrateur Skorpius | Mitrailleuse Cognis; Lance-missiles Disruptor; Canon Ferrumite; Coque blindée | Cognis heavy stubber; Disruptor missile launcher; Ferrumite cannon; Armoured hull |
| Ferro-échassiers Ballistarii | Autocanon Cognis jumelé; Pieds de Ferro-échassier | Twin cognis autocannon; Ironstrider feet |
| Onagre des Dunes | Eclateur à Phosphore Lourd Onagre Jumelé; Mitrailleuse Cognis; Pattes d'Onagre des dunes; Datacâble à large spectre | Twin Onager heavy phosphor blaster; Cognis heavy stubber; Dunecrawler legs; Broad spectrum data-tether |
| Robots Kastelan | Crémateur Incendine; Paire de poings de Kastelan | Incendine combustor; Twin Kastelan fist |
| Compilateur Cybernétique | Pistolet du Mechanicus; Gantelet énergétique | Mechanicus pistol; Power fist |

Multi-profile aliases are validated against the complete profile sets rather than a display-name match alone:

- Thulia Ghuld's Jericho resonator maps to its two ALN profiles (Titanic Impact and Shockwave); the Rod of the War Forge maps to Strike and Sweep.
- Plasma caliver maps to its Standard and Supercharge profiles for Skitarii.
- Kataphron plasma culverin maps to its Standard and Supercharge profiles.

Two detachment enhancements are also translated in the Adeptus Mechanicus scope: `[Cohorte d'Eradication] Amplificateur de Sceau Martial` → `Martial Signatum Amplificator`, and `[Cohorte Cybernetica] Nécromécanicien` → `Necromechanic`. In this roster, the Manipulus's Martial Signatum Amplificator and the Datasmith's Necromechanic are both imported as catalogue selections.

### Explicit Skitarii equipment allocation

The ALN `.figs` entries identify the Alpha equipment separately from the generic unit-level equipment totals. The resolver therefore keeps the Alpha's model-specific loadout intact and assigns the generic `Fusil Galvanique` and `Arme de corps à corps` rows to the ordinary `Skitarii Ranger` model through `unitEquipmentAssignments`. This prevents a false ambiguity between the Alpha and the other Rangers while preserving the explicit source composition. The two Ranger cards are still resolved independently.

## Preserved blocker: Kataphron Destroyers

The six-model ALN card lists six `Eclateur à phosphore` (Phosphor blaster) and six `Lance-flammes Cognis` (Cognis flamer) selections. In the pinned `Kataphron Destroyer` model entry (ID `7e22-794e-1cbd-1eb0`), these two upgrades occupy the same `Wargear 2` selection group. That group has a maximum of **one** selection per model. The catalogue separately places the `Kataphron plasma culverin` in `Wargear 3`, so its presence does not resolve the Wargear 2 conflict.

The resolver correctly reports a catalogue-constraint failure: two Wargear 2 choices are selected for six models even though the group permits only one. Both equipment names are recognized, but the list's combination cannot be represented by this pinned catalogue entry. No alias, model-composition override or forced selection is applied. This card remains blocked until the source list or a later catalogue revision establishes a compatible loadout.

## ROSZ export boundary

The complete 15-selection Ebarse roster is **not exportable** while the Kataphron Destroyers' Wargear 2 choices remain mutually exclusive. The production all-or-nothing gate rejects the full list.

A diagnostic subset containing the **14 verified selections** serializes successfully into a ROSZ archive. The integration test reopens the archive, verifies the embedded ROS document and game-system metadata, checks the Adeptus Mechanicus root catalogue ID/revision, and compares every exported top-level selection with the ready resolver reports. This partial archive is a regression artefact, not a substitute for the complete submitted army.

## Regression coverage and status

- `tests/admech-catalogue.integration.test.js` validates the source totals, two separate Ranger cards, leader/support role labels, pinned catalogue root and dependencies, all 15 routes, 14 ready selections, the exact six Phosphor blaster and six Cognis flamer source counts on six Destroyers, and the catalogue's one-choice Wargear 2 blocker.
- `tests/faction-aliases.test.js` checks representative faction-scoped unit/model/equipment aliases, both Skitarii Alpha mappings, the Ranger unit-level equipment assignments and enhancement aliases.
- The latest full branch workflow passed on code/test commit `532dd5f9fe61bed7aebc8d12455d4946eea4e548`: **499 tests passed, 0 failed, 0 skipped** ([GitHub Actions #52799216607](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52799216607)).
- Temporary coverage console output has been removed; the 14/15 outcome and the preserved blocker are enforced by assertions.

Adeptus Mechanicus remains **In progress** because this report covers one public roster, not the full faction unit, model, equipment and enhancement space. No production deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance is claimed. Final manual acceptance remains deferred to batches of five units.
