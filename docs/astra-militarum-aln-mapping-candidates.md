# Astra Militarum ALN mapping candidates

## Source roster and measured totals

- Public list: [Astra Militarum : V11 Briscards V3](https://40k.armylistnetwork.com/liste-2099089-v11_briscards_v3.html), by Bobione.
- Retained parser fixture: `tests/fixtures/aln-astra-militarum-bobione-v11.html`.
- The page title and footer both measure **2,000 points / 51 models / 17 units**.
- The source page carries Army List Network's site-wide Creative Commons Attribution-NonCommercial-ShareAlike 3.0 notice (CC BY-NC-SA 3.0). The source URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`.

## Pinned catalogue

The tests use the Astra Militarum root from [`wn-mitch/40kdc-data`](https://github.com/wn-mitch/40kdc-data), source commit `3020ada1eab676da822502293880cc0828835bc8`, pinned at revision **10602**:

- Root: `Imperium - Astra Militarum.cat`, ID `b0ae-12a5-c84-ea45`.
- Linked dependencies: Library - Titans, Agents of the Imperium Library, Imperial Knights Library, Astra Militarum Library and Unaligned Forces.
- Matching game system: `Warhammer 40,000.gst`.

Catalogue file provenance and the source project's CC BY 4.0 attribution are recorded in `tests/fixtures/astra-militarum-11e/ATTRIBUTION.md`.

## Resolution outcome

All **17/17** source card records route to the pinned Astra Militarum catalogue. **11/17** resolve fully with no issues. Six blocked records are retained as non-exportable pending catalogue/source reconciliation.

| ALN card | Catalogue target | Outcome |
|---|---|---|
| Fantômes de Gaunt | Gaunt's Ghosts | Ready; all six named characters and their individual weapons map to the six corresponding catalogue models |
| Commandant de Leman Russ | Leman Russ Commander | Ready; all selected weapons and upgrades resolve |
| Commandant de Rogal Dorn | Rogal Dorn Commander | Ready; all selected weapons and upgrades resolve |
| Pupilles du Tempestus | Tempestus Scions | Ready; one Tempestor plus four Scions, each with a distinct verified loadout |
| Sapeurs de Krieg (first card) | Krieg Combat Engineers | Blocked; ALN Fusil à pompe de combat is 18 inches, while the pinned Combat shotgun profile is 12 inches. The profile conflict also prevents the aggregate Autopistol and close-combat equipment from resolving to a unique parent option. |
| Sapeurs de Krieg (second card) | Krieg Combat Engineers | Blocked by the same 18-inch ALN versus 12-inch catalogue Combat shotgun range conflict and the resulting ambiguous aggregate Autopistol / close-combat parent allocation. |
| Escouade de Taurogryns (first card) | Bullgryn Squad | Ready; all selected mauls and brute shields resolve |
| Escouade de Taurogryns (second card) | Bullgryn Squad | Ready; all selected mauls and brute shields resolve |
| Hellhound | Hellhound | Ready |
| Leman Russ Eradicator | Leman Russ Eradicator | Ready |
| Leman Russ Exterminator (first card) | Leman Russ Exterminator | Ready |
| Leman Russ Exterminator (second card) | Leman Russ Exterminator | Ready |
| Leman Russ Vanquisher | Leman Russ Vanquisher | Ready |
| Escouade d'état-major du Militarum Tempestus | Militarum Tempestus Command Squad | Blocked; the Tempestor Prime source loadout selects both Bolt pistol and Command Rod in the same catalogue Wargear 1 group, whose maximum is one selection. The catalogue offers them as separate parent options and contains no combined option. The four standard Scion loadouts are otherwise resolved. |
| Psyker Primaris | Primaris Psyker | Blocked; the ALN Pistolet laser profile has BS 4+, while the linked Primaris Psyker Laspistol profile in the pinned catalogue has BS 3+. Its other listed weapon characteristics match. |
| Troupes de Choc Cadiennes | Cadian Shock Troops | Blocked; the Sergeant's source loadout pairs Chainsword with Sergeant's autogun. The catalogue offers Bolt pistol + Chainsword, Chainsword + Laspistol, or Close combat weapon + Sergeant's autogun, but no parent option containing the source pair. |
| Taurox Primus | Taurox Prime | Blocked; the ALN Storm bolter profile has BS 4+ versus the catalogue Taurox Storm bolter's BS 3+, and the ALN Taurox gatling cannon has 12 attacks versus 8 in the pinned catalogue. The default catalogue battle cannon selection is not accepted as a substitute for the source gatling cannon. |

## Parser and alias evidence

All French-to-catalogue aliases are scoped to the normalized root key `imperium astra militarum`; they do not alter mappings for other Imperial factions.

- Gaunt's Ghosts is represented in the ALN fixture by six individually named equipment blocks, one per model. The parser now reconstructs a model roster from these records only when every block represents exactly one model, every model name is unique, and the number of named records equals the declared unit size. The test asserts the six exact source names and confirms their model count.
- Gaunt, Corbec, Larkin, Rawne, Mkoll and Bragg each receive their own catalogue loadout. Shared named knife equipment and each character's distinct weapon are checked by the integration test.
- The Tempestus Scions test checks the Tempestor and each of the four standard Scions separately, including Hot-shot laspistol + Vox-caster, Meltagun, Plasma gun and Hot-shot lasgun loadouts.
- Krieg unit-level equipment is explicitly assigned to the standard Krieg Combat Engineer model, not to the Watchmaster. The test verifies the exact four standard-engineer loadout groups and their multiplicities.
- The catalogued composite-option and profile blockers are tested against the underlying model selection groups and weapon characteristics rather than inferred from names alone. The two Krieg cards remain blocked because the ALN Combat shotgun range is 18 inches versus 12 inches in the pinned catalogue; the profile refusal also leaves Autopistol and close-combat parent allocation ambiguous.

## ROSZ export boundary

The complete 17-card roster is **not exportable** while six records remain blocked by source/catalogue profile conflicts or ambiguous equipment allocations. The production all-or-nothing gate rejects the full list instead of dropping those cards.

A diagnostic archive containing the **11 fully resolved selections** now passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the Warhammer 40,000 game-system ID, Astra Militarum root catalogue ID and revision, all eleven ready top-level selections including the repeated Bullgryn and Leman Russ Exterminator cards, and named Gaunt's Ghosts model selections. The six blocked cards are explicitly excluded. This subset is a diagnostic artifact, not the complete submitted army.

## Automated validation

The regression is in `tests/astra-militarum-catalogue.integration.test.js`. The complete branch workflow passed **331/331 tests, 0 failures**: [GitHub Actions run #51879769068](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51879769068), on test commit [`f0a5c3a`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/f0a5c3a82f871f370e5262fb9b7aeb7eff0fcf2e).

## Remaining scope

This is one source-backed roster, not proof that every Astra Militarum unit, detachment, enhancement or equipment variant has been covered. **Astra Militarum remains In progress** in the faction matrix. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction-wide mapping phase is complete.
