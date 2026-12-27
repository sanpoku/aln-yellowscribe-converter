# Tyranids ALN mapping candidates

## Scope and source provenance

This report records one source-backed Tyranids V11 roster and the corresponding pinned BattleScribe catalogue pack. It is a measured integration result for this list, not a declaration that all Tyranids units or options are covered.

- ALN list: [Tyranides V11 2000pts by Areath](https://40k.armylistnetwork.com/liste-2067572-tyranides_v11_2000pts.html)
- Author shown on the source page: Areath.
- Source-page licence notice: Creative Commons Attribution-NonCommercial-ShareAlike 3.0 (CC BY-NC-SA 3.0).
- Archived input: `tests/fixtures/aln-tyranids-areath-v11.html`, retaining the list table used by the parser tests.
- Catalogue source: [40kdc-data](https://github.com/wn-mitch/40kdc-data), pinned to commit `3020ada1eab676da822502293880cc0828835bc8` (`bsdata-v1.6.2`), CC BY 4.0, attributed to Alpaca Software and 40kdc community contributors.
- Root: `Xenos - Tyranids`, catalogue ID `b984-7317-81cc-20f`, revision `10602`.
- Dependencies: `Library - Tyranids.cat`, `Unaligned Forces.cat` (linked library), and matching `Warhammer 40,000.gst`.

The ALN page's visible list totals **2,000 points**, **19 separate selections**, and **66 models**. The two Lictor cards remain separate selections in the parser output. The archived source URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`; catalogue licensing and file attribution are recorded in `tests/fixtures/tyranids-11e/ATTRIBUTION.md`.

## Verified resolver outcome

**18/19 selections ready**

All **19/19** roster selections route to one catalogue entry. **18/19** also pass model, equipment and catalogue-constraint validation. The only blocked entry is Genestealers.

| ALN entry | Catalogue route | Result |
|---|---|---|
| La Mort Subite | Deathleaper | Ready |
| Le Maître des Essaims | The Swarmlord | Ready |
| Neurotyran | Neurotyrant | Ready |
| Primat Tyranide avec Bioknout | Tyranid Prime with Lash Whip | Ready |
| Tyran des Ruches Ailé | Winged Hive Tyrant | Ready; unmatched Neuronodule retained as a non-blocking note |
| Hormagaunts (10), two separate cards | Hormagaunts | Both ready |
| Termagants (10) | Termagants | Ready |
| Barbgaunts (5) | Barbgaunts | Ready |
| Biovores | Biovores | Ready |
| Bondisseurs de Von ryan (6) | Von Ryan's Leapers | Ready |
| Genestealers (10) | Genestealers | Blocked: weapon-profile Strength mismatch |
| Guerriers Tyranides avec Bio-armes de mêlée (3) | Tyranid Warriors with Melee Bio-weapons | Ready |
| Lictor, two separate cards | Lictor | Both ready |
| Neurolictor | Neurolictor | Ready |
| Emissaire Norne | Norn Emissary | Ready |
| Psychophage | Psychophage | Ready |
| Tueur-Hurleur | Screamer-Killer | Ready |

## Faction-scoped unit and model aliases

The seven source labels are explicitly routed to the pinned catalogue entries:

- `La Mort Subite` → `Deathleaper`.
- `Le Maître des Essaims` → `The Swarmlord`.
- `Neurotyran` → `Neurotyrant`.
- `Primat Tyranide avec Bioknout` → `Tyranid Prime with Lash Whip`.
- `Tyran des Ruches Ailé` → `Winged Hive Tyrant`.
- `Bondisseurs de Von ryan` → `Von Ryan's Leapers`, with the model mapped to `Von Ryan's Leaper`.
- `Tueur-Hurleur` → `Screamer-Killer`.

These aliases are selected only for the normalized `Xenos - Tyranids` root and do not affect identical labels in other factions.

## Equipment and weapon-profile aliases

All equipment aliases below are scoped to the named Tyranids unit, rather than exposed as global translations.

| ALN unit | ALN equipment label | Pinned catalogue option |
|---|---|---|
| Deathleaper | Serres et griffes de Lictor | Lictor claws and talons |
| The Swarmlord | Impulsion Synaptique | Synaptic pulse |
| The Swarmlord | Sabres d'os | Bone sabres |
| Neurotyrant | Hurlement psychique | Psychic scream |
| Neurotyrant | Griffes et fouets de Neurotyran | Neurotyrant claws and lashes |
| Tyranid Prime with Lash Whip | Bioknout | Lash whip |
| Tyranid Prime with Lash Whip | Griffes tranchantes | Scything talons |
| Tyranid Prime with Lash Whip | Serre perforante | Rending claw |
| Winged Hive Tyrant | Epée d'os monstrueuse et Bioknout | Monstrous bonesword and lash whip |
| Winged Hive Tyrant | Griffes de Tyran | Tyrant talons |
| Von Ryan's Leapers | Serres de Bondisseur | Leaper's talons |
| Norn Emissary | Vrille Psychique | Psychic Tendril |
| Screamer-Killer | Hurlement bioplasmique | Bio-plasmic scream |
| Screamer-Killer | Griffes de Tueur-Hurleur | Screamer-Killer talons |

The Norn Emissary's `Vrille Psychique` alias is validated against all three ALN weapon rows: Neuroparasite, Neurodécharge and Neurorayon. They correspond to the three pinned `Psychic Tendril` profiles (Neuroparasite, Neuroblast and Neurolance). The resolver therefore checks the complete ranged profile set, not just the display name.

## Preserved blocker: Genestealers

The source ALN profile for `Serres et griffes de Genestealers` has **Strength 4**. The pinned `Genestealers claws and talons` catalogue profile has **Strength 6**; the remaining weapon characteristics do not remove this contradiction. A Tyranids-unit-scoped name alias now maps the French label to `Genestealers claws and talons`, but it does not bypass weapon-profile validation: the option remains unmatched because Strength conflicts. No profile override is configured. The selection therefore remains blocked.

This is intentional fail-closed behavior: a translated name is insufficient when the actual weapon profile conflicts with the pinned catalogue. A later ALN list using a matching V11 profile can be added as a separate regression fixture rather than weakening this assertion.

## ROSZ export boundary

The complete 19-selection roster is **not exportable** while Genestealers remains blocked by the ALN Strength 4 versus catalogue Strength 6 weapon-profile mismatch. The production all-or-nothing gate rejects the full roster rather than silently omitting that selection.

A diagnostic archive containing the **18 fully resolved selections** now passes ZIP serialization and reopening as a `.rosz` with one embedded `.ros` roster. The regression checks the Warhammer 40,000 game-system ID, Tyranids root catalogue ID and revision, all eighteen ready top-level selections, both separate Hormagaunts and Lictor cards, and the Norn Emissary's Psychic Tendril selection. Genestealers is explicitly excluded. This subset is a diagnostic artifact, not the complete submitted army.

## Regression coverage and status

- `tests/tyranids-catalogue.integration.test.js` validates the source totals, duplicate Lictor cards, pinned root catalogue, all 19 routes, full-roster export rejection and an 18-selection diagnostic ROSZ archive.
- `tests/faction-aliases.test.js` covers the new normalized Tyranids alias defaults and the three-profile Norn mapping.
- The complete branch workflow passed **367/367 tests, 0 failures** after the scoped Genestealers name alias was added: [GitHub Actions run #52037115743](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52037115743), on test commit `b40d34662b87b6538c6270bc80c655076a1fc3a2`.
- The focused catalogue pipeline suite passes **47/47** in [run #51634531651](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51634531651).

Tyranids remains **In progress** because this report covers one public roster, not the full faction option space. No production deployment, merge to `main`, YellowScribe import or Tabletop Simulator manual acceptance is claimed; the manual acceptance campaign remains deferred until the end of the project.
