# Emperor's Children ALN mapping candidates

## Source and catalogue provenance

The source-backed fixture is the public Hardal roster [Emperor's Children : 980 points](https://40k.armylistnetwork.com/liste-1937009-emperors_children.html). Its archived ALN table is `tests/fixtures/aln-emperors-children-980pt.html`; the author, URL and source-page attribution are recorded in `tests/fixtures/ALN-SOURCES.md`.

The pinned 11th-edition catalogue pack is from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), commit `3020ada1eab676da822502293880cc0828835bc8`. The fixture includes the Emperor's Children root and library, plus the Chaos Space Marines root and library required by imported Chaos Terminator options. Attribution is recorded in `tests/fixtures/emperors-children-11e/ATTRIBUTION.md`.

## Roster parsing and faction routing

The list footer confirms **980 points / 9 card records / 30 models**. The two attached character cards are retained as separate records rather than merged into their led units. Both copies of the Tormentors selection remain separate.

An initial mapping audit found that the built-in faction alias key used an apostrophe while the catalogue-name normalizer converts punctuation to spaces. The configuration key is now normalized to `chaos emperor s children`, matching the root catalogue name. A dedicated regression verifies that `getDefaultFactionAliases("Chaos - Emperor's Children")` retrieves the expected unit aliases; all nine cards now match a unique top-level catalogue entry.

## Ready selections

The current tested resolver outcome is **2/9 cards ready**:

| ALN card | Catalogue entry | Result |
|---|---|---|
| Infracteurs | Infractors | Ready; one Obsessionist and four Infractors are preserved. The four standard models receive their Bolt pistols and Duelling sabres, and one specific Infractor receives the Icon of Excess. |
| Ferrocerberus | Maulerfiend | Ready; two Magma cutters and one Maulerfiend fists selection are resolved. |

These reports contain no unresolved model, equipment or catalogue-constraint issues.

## Intentional blockers

Seven card records remain blocked for evidence-backed reasons:

| ALN card | Exact blocker | Why it remains blocked |
|---|---|---|
| Seigneur Exultant | Toughness | ALN records T4; the pinned Lord Exultant Unit profile is T5. |
| Tourmenteurs (first card) | Model-level wargear allocation | The roster contains four Tormentors with two Boltguns, one Meltagun and one Plasma gun, plus one Icon of Excess. The catalogue places the icon and the gun choice in separate mutually exclusive groups. The ALN aggregate does not identify which gun-bearing model carries the icon, so the resolver refuses to invent that pairing. |
| Tourmenteurs (second card) | Model-level wargear allocation | The same independent group constraints apply to this separate card; the missing bearer identity cannot be inferred safely. |
| Rhino du Chaos | Combi-bolter profile | ALN records S4 / AP0; the pinned catalogue Combi-bolter profiles expose S5 / AP−1. The translated label is insufficient to override the profile conflict. |
| Marines du Vacarme | Wounds | ALN records W2; the pinned Noise Marine and Disharmonist Unit profiles specify W3. |
| Terminators du Chaos | Toughness | ALN records T5; the pinned Chaos Terminator Unit profiles specify T6. |
| Seigneur Kakophoniste | Toughness | ALN records T5; the pinned Lord Kakophonist Unit profile specifies T6. |

The tests compare these source and catalogue characteristics directly. No alias is used to suppress a profile contradiction, and no arbitrary Tormentor wargear bearer is selected.

## Independent NearX source sample

The public [NearX "EC Jan 2026" roster](https://40k.armylistnetwork.com/liste-1947574-ec_jan_2026.html) contains another five-model `Tourmenteurs` card with a much simpler loadout: four standard models have Bolters and close-combat weapons, while one named Obsessionist has a Bolt pistol and power sword. The faction-scoped aliases map those four source labels to their catalogue equipment names, but the model profiles still conflict: ALN records **T4** for both the Obsessionist and standard Tormentors, whereas the pinned catalogue records **T5** for `Obsessionist` and `Tormentor`. The new structured source-derived regression confirms the exact 1+4 model composition, finds the two catalogue model entries, and then preserves the T4/T5 blocker. It does not emit a ROSZ for the card.

This is a second source sample, not a change to the Hardal roster result above: the latter remains **2/9 ready**, with seven intentionally blocked records.

## ROSZ export boundary

The complete nine-card, 980-point roster is **not exportable** while seven cards remain blocked by model-profile mismatches, the Rhino weapon-profile mismatch and unresolved Tormentor equipment allocation. The production all-or-nothing gate rejects the full roster rather than dropping those selections.

A diagnostic archive containing the **two fully resolved selections**, Infractors and Maulerfiend, now passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the Warhammer 40,000 game-system ID, Emperor's Children root catalogue ID and revision, and the exact two top-level selections. This subset is a diagnostic artifact, not the complete submitted army.

## Regression coverage and status

The dedicated tests are in `tests/emperors-children-catalogue.integration.test.js`. They protect the Hardal 9-card / 30-model / 980-point parser totals, normalized faction alias lookup, all nine catalogue routes, all seven blockers and the two-selection diagnostic ROSZ export. A separate NearX structured ALN record regression protects the five-model Tormentor split and the T4/T5 refusal before export.

The latest complete branch workflow passed **484/484 tests, 0 failures and 0 skipped**: [GitHub Actions run #52584918132](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52584918132), tested code commit `25b4b4e75aa1b008c74d53cc8a091ab515e0f9cd`. The NearX Tormentor regression confirms that correct equipment labels do not override the catalogue's T5 profile when the source reports T4.

Emperor's Children remains **In progress**. This 980-point roster is one source-backed sample, not exhaustive coverage of every unit, weapon and enhancement in the faction. Final YellowScribe and Tabletop Simulator acceptance remains deferred until the wider faction-mapping campaign is complete.
