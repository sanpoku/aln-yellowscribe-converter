# Orks: source-backed ALN mapping candidates

## Scope and source

This report records the first Orks public roster exercised end-to-end by ArmyBridge against a pinned 11th-edition catalogue. It is a fixture-specific mapping result, not a declaration that the faction is complete.

- Public ALN list: [Orks : Liste 2000 point](https://40k.armylistnetwork.com/liste-2121227-liste_2000_point.html)
- Author shown by the page: Vulkan48.
- Page heading: “2000 point”; actual ALN roster total: **1,980 points**.
- Original displayed roster: 11 unit rows and 69 models.
- Parser result: **15 selections / 69 models**, because the `[4X]` Gretchins row is expanded into four separate unit selections.
- Archived HTML: `tests/fixtures/aln-orks-vulkan48-v11.html`.
- Source URL and author: `tests/fixtures/ALN-SOURCES.md`.

The ALN page carries a CC BY-NC-SA 3.0 notice. Its archived HTML is retained as a parser regression input with the source URL and author attributed; it is not presented as ArmyBridge-authored army content.

## Pinned catalogue

The integration uses the same fixed data revision as the application's catalogue archive:

- Repository: [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data)
- Release: `bsdata-v1.6.2`
- Exact source revision: `3020ada1eab676da822502293880cc0828835bc8`
- Root file: `Orks.cat`
- Root catalogue name: `Xenos - Orks`
- Root catalogue ID: `a55f-b7b3-6c65-a05f`
- Root revision: `10602`
- Matching game-system file: `Warhammer 40,000.gst`

The files are stored under `tests/fixtures/orks-11e/`. Their CC BY 4.0 provenance and attribution to Alpaca Software and 40kdc community contributors are recorded in `tests/fixtures/orks-11e/ATTRIBUTION.md`.

## Automated outcome

The test suite in `tests/orks-catalogue.integration.test.js` validates the public-page parser and resolves every expanded selection against the pinned catalogue.

**13 of 15 selections are ready; 2 remain blocked.** The ready selections are Ghazghkull Thraka, Boss Snikrot, four Gretchin units, two Meganobz units, Nazdreg, one Warboss in Mega Armour, two Tankbusta/Kass'Tanks units and one Battlewagon.

The parser regression asserts the actual 1,980-point total, 15 expanded selections, 69 models, all Orks faction keywords, the four Gretchin copies, both five-model Meganobz squads and both six-model Kass'Tanks squads. It also checks the Kass'Tanks mixed composition: five Tankbustas plus one Boss Nob, with the Nob's equipment block kept separate.

The two selections that remain blocked are:

| ALN selection | Catalogue match | Observed issue |
|---|---|---|
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | The unit-scoped alias now identifies `Outils de Gros Mek` as `Big Mek's Toolz`. The source profile is A3 / WS4+ / S5 / AP0 / D1, while the pinned catalogue profile is A4 / WS3+ / S5 / AP0 / D1. The report names the catalogue candidate and records an explicit weapon-profile conflict; the selection remains blocked. |
| Mek | Mek | The unit-scoped alias identifies `Outils de Gros Mek` as `Mek's Toolz`. The source profile is A3 / WS3+ / S4 / AP0 / D1, while the pinned catalogue profile is A3 / WS3+ / S5 / AP0 / D1. Strength differs, so the selection remains blocked despite the resolved catalogue option name. |

Two other entries carry non-blocking unmatched-enhancement notes: the Warboss in Mega Armour and Battlewagon. They are still marked ready because the unresolved enhancements are preserved as notes rather than fabricated catalogue selections; this behavior is covered by the shared resolver's enhancement handling.

## Alias work included

The faction-scoped defaults in `faction-aliases.js` map the observed French ALN labels to the pinned catalogue vocabulary, including:

- `Gros Mek avec Kanon Shokk` to `Big Mek with Shokk Attack Gun`, with the unit-scoped `Kanon Shokk` → `Shokk Attack Gun` equipment alias.
- `Rugissement de Mork` to `Mork's Roar`, with both Aimed and Point Blank profile rows.
- `Pétoire Grot` to `Grot Blasta`.
- `Arme kombinée` to `Kombi-weapon`, with its three catalogue firing profiles.
- `Diskeuz'` and `Paire de Diskeuz'` to `Killsaw` and `Twin Killsaws`.
- `Klateur Kustom X` to `Kustom Blasta X`, with its melee and three ranged profile variants.
- `Lance-rokettes Kikass` to `Busta Rokkit Launcha`, with Standard and Hunter profile rows.
- `Plant’zig` to `Gitstikka`, and `Marteau kikraz` to `Smash Hammer`.

The `Outils de Gros Mek` label is mapped only within each relevant unit: `Gros Mek avec Kanon Shokk` targets `Big Mek's Toolz`, while `Mek` targets `Mek's Toolz`. The same Big Mek scope maps `Kanon Shokk` to `Shokk Attack Gun`. Vulkan48's Shokk Attack Gun profile matches the catalogue, but the card stays blocked on its Big Mek's Toolz conflict. Cocotier62's older Shokk profile is identified as the same catalogue option and explicitly blocked on its attacks, Strength and Damage mismatch. The `Kamion` scope identifies `Gros fling'` as `Dual Big Shoota` and `Roues kloutées` as `Spiked Ram`; these remain candidate-only names because ALN reports one gun rather than the catalogue's combined pair and the melee WS values differ. The resolver's opt-in diagnostic records these specific candidate options for the affected units only; other factions retain their existing report shape. These aliases do not weaken catalogue min/max constraints or override weapon characteristics.

## Verification and status

The test file asserts the two distinct unit-scoped Toolz aliases, the exact source and catalogue weapon profiles, the explicit mismatch reason and candidate catalogue option names, and the fact that both units remain blocked. The full branch workflow [run #52740757117](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52740757117) passed **493/493 tests, 0 failed and 0 skipped**, on code/test commit `91eb1ffef9433b2c84b8c56ff0ce1b33de2270bb`.

Orks remains **In progress**. This evidence covers one 1,980-point roster and its tested unit/equipment combinations, not every Orks unit, enhancement, option or list shape. Further public lists should exercise additional unit families and continue validating the remaining profile, composition and catalogue-constraint blockers before broader support is claimed. Manual YellowScribe and Tabletop Simulator acceptance remains deferred until the faction coverage campaign is complete; no production deployment or merge to `main` was part of this verification.


## Second public roster: Cocotier62 (1,960 points)

A second public list, [Orks : 2000 v11 by Cocotier62](https://40k.armylistnetwork.com/liste-2025055-2000_v11.html), is now archived as `tests/fixtures/aln-orks-cocotier62-v11.html`. The source page shows **1,960 points, 94 models and 21 units**. Its repeated selections are expanded and preserved as 21 separate ALN records. The author's name and source URL are recorded in `tests/fixtures/ALN-SOURCES.md`; no additional licence statement is asserted in the fixture because the captured source metadata did not expose one clearly.

The same pinned `Orks.cat` / `Warhammer 40,000.gst` pack is used. The resolver routes all 21 entries to a catalogue unit, so there are no `unit_not_found` failures, but only **1/21 is fully ready: Zodgrod Wortsnagga**. The other 20 stay blocked on model identity, profile or equipment evidence. This distinction matters: catalogue routing is working, but it does not certify that the ALN loadout is compatible with the pinned catalogue.

The test in `tests/orks-second-catalogue.integration.test.js` covers the source totals, three Warboss copies, two three-model Deffkopta squads, the two Gretchin-with-Runtherd compositions (11 and 22 models), the exact-profile weapon alias candidates and the full resolver outcome.

### What remains blocked

| Source selection(s) | Count | Why the resolver keeps them blocked |
|---|---:|---|
| Mozrog Skragbad | 1 | The ALN model profile is T8 / W8, while the pinned catalogue profile is T9 / W10. The mismatch is a hard statline conflict, so a name match cannot make the model ready. |
| Boss de Guerre | 3 | All three ALN copies use T5, while the pinned Warboss profile uses T6. The model mismatch blocks safe assignment of the Kustom Shoota / Kustom Choppa loadout. |
| Gros Mek avec Kanon Shokk | 1 | The unit-scoped alias identifies `Kanon Shokk` as `Shokk Attack Gun`, but the source profile is A D6+1 / S9 / AP-4 / D D6 versus catalogue A D3+3 / S12 / AP-4 / D D6+1. The resolver reports this exact candidate and profile conflict; the selection remains blocked. |
| Boyz | 3 | The ALN Boss Nob has W2, while the pinned catalogue Nob has W3 (the ordinary Boy profile has W1). The special model row cannot be forced onto the Nob entry, and the catalogue squad minimum remains unsatisfied; older Rokkit Launcha / Choppa profiles also differ from current options. |
| Kamion | 3 | The unit-scoped candidate aliases identify `Gros fling'` as `Dual Big Shoota` and `Roues kloutées` as `Spiked Ram`. The first ALN profile is A3 / BS5+ / S5 / AP0 / D1, while the catalogue's combined two-gun option is A6 / BS5+ / S5 / AP0 / D1. The melee profile is WS4+ in ALN versus WS3+ in the catalogue. Both options are reported by name with explicit profile conflicts; all three Kamion entries remain blocked. |
| Gretchins avec Fouettard | 2 | The ALN Gretchin profile is SV 7+ / OC 2, versus the catalogue Gretchin model at SV 6+ / OC 1. The ALN Fouettard profile matches the Gretchin unit's separate Runtherd Unit profile (including W2), but the selectable Models group contains only Gretchin. The catalogue's standalone Runtherd model is a separate W3 / 32mm entry and is not linked into this unit's composition. |
| Boyz sur Squigliers | 3 | All ALN model rows use T7, while the pinned Squighog Boy and Nob on Smasha Squig profiles use T6. Several weapon labels and the Squig-bomb allocation also remain unresolved. |
| Boit'kitu | 1 | The ALN profile uses T6, while the pinned Killa Kan profile uses T7. Even the profile-verified `Pince de Boit'` → `Kan klaw` alias cannot make the unit ready while this statline conflict remains. |
| Dred eud' la Mort | 1 | The unit profile matches Deff Dread (T9 / W8). The two `Gros fling'` selections match `Big shoota` exactly and now resolve separately into the catalogue's Wargear 1 and Wargear 2 groups. `Lance-rokettes` is identified as `Rokkit launcha`, but ALN A D3 / S9 conflicts with catalogue A2 / S10. `Méga-klateur kustom` is identified as `Kustom mega-blasta`, but ALN Damage D6 conflicts with catalogue Damage 3. `Pince de dread` (count 2) remains unresolved because ALN A4 differs from `Dread Klaws` A5 and `Extra Klaw` A1. `Pieds kikraz’` has no direct selectable catalogue option. The two candidate guns remain blocked and no guessed claw/feet aliases are added. |
| Kopters d'la Mort | 2 | The T6 / W4 model profile matches Deffkopta. Unit-scoped aliases identify `Kalibr'` as `Slugga`, `Rokettes de kopter` as `Rokkit launcha`, `Méga-klateur kustom` as `Kustom mega-blasta`, and `Lames kitourn'` as `Spinnin' blades`. The latter three remain blocked by exact ALN/catalogue profile conflicts. `Kalibr'` matches Slugga numerically, but both available composite bundles contain Slugga, so the pistol cannot identify a unique parent choice. The ALN list requests both the Rokkit launcha and Kustom mega-blasta, although those are offered by mutually exclusive catalogue bundles; both Kopter units remain blocked. |

### Kamion: exact weapon-profile blockers

The Cocotier62 roster reports three identical Kamion selections. The ALN `Gros fling'` row has A3, BS5+, Strength 5, AP0 and Damage 1; the pinned catalogue's `Dual Big Shoota` is a composite entry with A6, BS5+, Strength 5, AP0 and Damage 1. The catalogue profile aggregates two Big Shootas, while ALN reports the per-gun profile, so the current resolver does not scale or infer this relationship.

The ALN `Roues kloutées` row has A3, WS4+, Strength 6, AP0 and Damage 1. The catalogue `Spiked Ram` has A3, WS3+, Strength 6, AP0 and Damage 1, plus the catalogue keyword `Cleave 1`. The WS mismatch is a direct contradiction. A regression test compares these exact source and catalogue profiles and confirms that all three Kamion records remain blocked with `unmatched_equipment`.

### Gretchins avec Fouettard: unit profile versus selectable composition

The 11-model ALN card explicitly separates ten Gretchins from one Fouettard. Its Gretchin profile is M6 / T2 / Sv7+ / W1 / LD8+ / OC2; the pinned catalogue's selectable Gretchin model is M6 / T2 / Sv6+ / W1 / LD8+ / OC1. This is a direct characteristic contradiction, not an alias issue.

The Fouettard profile itself matches the `Runtherd` Unit profile stored on the catalogue Gretchin unit (M6 / T5 / Sv5+ / W2 / LD7+ / OC1). However, the unit's selectable Models group contains only Gretchin. The separate root `Runtherd` model entry has W3 and a 32mm base, and is not a selectable child of this Gretchin unit. The resolver must therefore keep the mixed composition blocked rather than silently substitute a separate model entry or treat a unit-level profile as a selected model.

The regressions compare the ALN Gretchin statline with the selectable catalogue Gretchin model, verify that the unit's Models group contains no separate Runtherd selection, and compare the ALN Fouettard W2 profile with the standalone catalogue Runtherd model's W3 profile. Both roster records stay blocked until the source/catalogue composition can be represented without inventing a model selection.

### Deffkopta and Deff Dread: exact profile evidence

The Cocotier62 roster includes two three-model Deffkopta units. Their T6 / W4 statline agrees with the catalogue Deffkopta profile. The scoped alias maps `Kalibr’` to `Slugga`, whose A1 / BS5+ / S4 / AP0 / D1 profile matches exactly. That match is not enough to determine the selected parent because both available composite bundles contain the same Slugga link. One catalogue bundle is `Choppas, Kustom mega-blasta, Slugga, Spinnin' blades`; the other is `Choppas, Rokkit launcha, Slugga, Spinnin' blades`. The ALN roster asks for both special guns at once, but the catalogue only offers them in separate mutually exclusive bundles.

The other three scoped aliases make the candidate options visible without bypassing profile checks. `Rokettes de kopter` maps to `Rokkit launcha`, but ALN is A D3 / BS5+ / S9 / AP-2 / D3 versus catalogue A2 / BS5+ / S10 / AP-2 / D3. `Méga-klateur kustom` maps to `Kustom mega-blasta`, but the ALN Damage D6 differs from catalogue Damage 3. `Lames kitourn’` maps to `Spinnin' blades`, but ALN is A6 / WS3+ / S5 / AP0 / D1 versus catalogue A4 / WS3+ / S5 / AP-1 / D1. Both repeated Deffkopta selections retain explicit candidate-profile issues and the shared-Slugga parent ambiguity; neither is exportable.

The Deff Dread unit profile matches T9 / W8. Its two `Gros fling’` entries are A3 / BS5+ / S5 / AP0 / D1, matching the pinned `Big shoota` profile exactly. The catalogue exposes two independent required choices, Wargear 1 and Wargear 2, each with a one-selection limit and a default `Big shoota`; the resolver now assigns one source Shoota to each group and the report contains two separate `Big shoota` selections.

The remaining Dread equipment is not silently normalized. The source `Lance-rokettes` is A D3 / BS5+ / S9 / AP-2 / D3, while the catalogue `Rokkit launcha` is A2 / BS5+ / S10 / AP-2 / D3. The `Méga-klateur kustom` label is identified as `Kustom mega-blasta`, but its ALN Damage D6 conflicts with the catalogue Damage 3. The source `Pince de dread` has A4; the catalogue's mandatory `Dread Klaws` has A5 and its separate `Extra Klaw` has A1, so neither is a safe profile match for the source row (count 2). The source `Pieds kikraz’` weapon has no direct selectable option in the inspected Deff Dread groups. Those groups are constrained to Wargear 1, Wargear 2 and Wargear 3, each with min/max one selection, so the positive Big Shoota assignment does not establish a valid full loadout.

The integration test now asserts the two distinct Big Shoota allocations, the exact candidate names and profile-conflict reasons for the Rokkit launcha and Kustom mega-blasta rows, and the continued unresolved status of the claws and feet. The Deff Dread and both Deffkopta selections remain blocked rather than receiving guessed aliases.

### Profile-verified equipment aliases

Three exact-profile correspondences are now explicitly represented in the Orks faction defaults:

- `Armes de grot de selle` → `Saddlegit's Shiv`.
- `Mâchoires de Squiglier` → `Squig's Jaws`.
- For `Boit'kitu` only, `Pince de Boit'` → `Kan klaw`.

The integration test compares the ALN Pince de Boit' profile with the corresponding catalogue profile before treating the alias as a supported vocabulary mapping. These aliases do not make a whole unit ready when its model profile or other equipment remains incompatible.

### Mozrog Skragbad: exact-name profile conflict

Mozrog already matches the catalogue model name exactly, so no translation alias is needed. The resolver compares the ALN profile (T8 / W8) with the pinned catalogue profile (T9 / W10) and records the contradiction explicitly. The unit remains blocked; an exact name is not allowed to override conflicting model characteristics.

The integration test now asserts the resolver's diagnostic fields as well as both source and catalogue values.
### Third Orks source: Killmut resolver audit

A third public ALN list adds a different legacy card layout and new model families: Ghazghkull Thraka, Wazdakka Gutsmek, Mekadakka de gros mek, Boyz, Boyz Alpagueurs, Gretchins, Motards de guerre, Trike Morkitu, Motoch'nill', Chariot d'guerre and Kanonnière. The semantic HTML snapshot preserves 18 displayed card rows / 59 models, including separate `Meneur` and `Appui` cards, two repeated Motards cards, two Trike Morkitu cards and two Motoch'nill cards.

The ALN heading advertises 2,000 points, but the public footer reports **2,015 points / 59 models / 12 army units**, 15 points over the stated limit. The heading/footer disagreement is retained as source metadata only; neither ALN points nor cost metadata is used by model resolution, equipment allocation or ROSZ export.

#### Profile-verified equipment and remaining blockers

**Boyz Alpagueurs:** the scoped aliases now map `Kalibr'` → `Slugga`, `Kikoup'` → `Choppa` using its Standard and Hunter source modes, and `Sékateur énergétik'` → `Power Snappa`. The source's ranged Kalibr' profile exactly matches Slugga, including Close-quarters and Lethal Hits; the two Kikoup' modes match the catalogue Choppa Standard/Hunter profiles and the Hunter-only Monster/Vehicle restriction; the Sékateur matches Power Snappa's A3 / WS3+ / S8 / AP-2 / D2 and Anti-Monster/Vehicle 4+ profile. ALN provides `Kalibr' (9)` at unit level and separately lists `Kalibr'` plus `Sékateur énergétik'` on the named Nob Alpagueur. `unitEquipmentAssignments` explicitly routes the nine unit-level Sluggas to the nine Beast Snagga Boy models, while the named Nob retains its own Slugga and Power Snappa. The resolved model split is nine Beast Snagga Boy (W1) plus one Nob (W3), and the complete card is now ready.

The resolver now reports **13/18 Killmut selections ready**: Ghazghkull Thraka, Gretchins, Chariot d'guerre (mapped to Battlewagon), Wazdakka Gutsmek, Mekadakka de gros mek, Nob Portétendar, Boss Dresseur, one Motards de guerre card, both Trike Morkitu cards, both Motoch'nill' cards and Boyz Alpagueurs.

- **Wazdakka:** `Chop’-traîne` maps to `Grabba dragga` using both exact profiles. The ranged mode matches A1 / BS2+ / S10 / AP-2 / D3 with Precision and Assault; the melee mode matches A6 / WS2+ / S10 / AP-2 / D3 with Lance and Cleave 2. The required composite bundle already contains Grabba dragga, so this exact alias clears Wazdakka's last unmatched item.
- **Trike Morkitu:** the ALN model identity maps to `Deffkilla Wartrike`. Its required bundle resolves all three children through the five exact source modes: `Fuzis kiboum` → `Boomstikks`; `Jet kitu` → `Killa Jet` (Burna and Cutta); `Pince Kichop'` → `Snagga Klaw` (ranged and melee). The comparisons include translated keywords (Assault/Lethal Hits, Cleave/Extra Attacks, Precision). The scoped enhancement alias `[Kulte d'la Vitess'] La Kompèt'` → `Competitive Streak` also resolves on the card that carries it. Both Trike Morkitu cards are now fully ready.
- **Motards de guerre:** `Double Kombi-rokette` maps to `Dual Kombi-rokkit`; both its Dakkagun and Busta Rokkit modes match the pinned catalogue profiles. One card becomes ready. The second remains blocked by an aggregate `Kikoup'` ambiguity and the catalogue's one-choice wargear constraint.
- **Kanonnière:** `Kanon` maps to `Kannon` through its exact Frag and Shell profiles. `Kanon Zzap` already matches `Zzap gun`. Both appear in Gunwagon's Wargear 5 group, whose minimum and maximum are exactly one; the unit therefore remains blocked rather than exporting two mutually exclusive weapons.
- **Ghazghkull Thraka**, **Gretchins** and **Chariot d'guerre** also resolve completely. The Chariot d'guerre source name routes to the Battlewagon catalogue entry.
- **Mekadakka de gros mek:** maps to `Big Mek Dakkarig`. `Canon Blitz` → `Blitzkannon`, `Lanceur Multi-klateur` → `Multi-busta Launcha`, and `Pieds kikraz’` → `Stompy Feet`. All three exact weapon profiles match the model's mandatory composite bundle, including Ignores Cover / Lethal Hits on the ranged weapons; the card is ready.
- **Nob Portétendar (Appui):** maps to `Bannernob`. `Fling'` → `Shoota` and `Kikoup' kustom` → `Kustom Choppa`; both profiles match exactly and the card is ready.
- **Boss Dresseur (Meneur):** maps to `Beastboss`. `Fling'` → `Shoota` and `Pince d’Alpagueur et Kikoup’ à Bestiass` → `Beast Snagga Klaw and Beastchoppa`; the ranged Rapid Fire / Lethal Hits and melee Sustained Hits 2 Monster/Vehicle profile match exactly; the card is ready.
- **Motoch'nill' (two cards):** both cards map to one `Wartrakk` model under `Wartrakks`. Their `Fling' kustom` → `Kustom shoota`, `Lanceur Multi-klateur` → `Multi-busta Launcha`, and `Kikoup' kustom` → `Kustom Choppa` profiles match exactly. The mandatory composite bundle contains all three weapons and the catalogue allows up to two Wartrakks; each separate one-model card is ready.
- **Médiboss:** the scoped identity alias now maps it to `Painboss`, while `Pince d'Alpagueur` is shown as a candidate for `Beast Snagga Klaw`. The source has A3 / WS4+ / S9 / AP-2 / D2; the catalogue has A3 / WS3+ / S10 / AP-2 / D2. The resolver exposes the mismatch and keeps the card blocked.

#### Five Killmut cards intentionally retained as blocked

The integration test asserts that these are the exact five non-ready card records in the 18-card source roster:

| ALN card | Why it remains blocked |
|---|---|
| `Boyz (20)` | The parsed composition is 19 `Boy` models plus one `Nob`. The pinned catalogue permits at most 18 `Boy` selections in this squad. The report also retains the unmatched `Kombi-karbo` and two `Lance-rokettes`, plus ambiguous aggregate `Fling'`, `Kikoup' kustom` and `Pince énergetik'` allocations. |
| `Boss de Guerre` (Meneur) | Its source card lists several ranged and melee equipment lines, but the resolver has not proven a complete legal Warboss loadout against the pinned catalogue's weapon profiles and parent choices. No equipment bundle is inferred from the translated unit name. |
| `Médiboss` | The `Painboss` identity is recognized, but the source `Pince d'Alpagueur` profile (A3 / WS4+ / S9 / AP-2 / D2) conflicts with the `Beast Snagga Klaw` candidate (A3 / WS3+ / S10 / AP-2 / D2). |
| Second `Motards de guerre (3)` card | The source's aggregate counts of three `Double Dakkafling'` and three `Kikoup'` cannot be safely allocated across the two standard Warbikers and the separately equipped Biker Nob. The catalogue uses different mandatory composite bundles for those model types. |
| `Kanonnière` | Both `Kannon` and `Zzap gun` are individually profile-verified, but they occupy the same catalogue Wargear 5 group, whose minimum and maximum are exactly one. |

The first Motards card is ready; this table refers only to the second of its two repeated source cards. The blocker set is tested directly, so a later resolver change cannot silently turn one of these cards ready by relaxing model counts, equipment ownership or catalogue exclusivity.


### Warboss, Boyz and Mozrog: additional weapon-profile audit

The third equipment pass compares the remaining Warboss, Boyz and Mozrog weapon rows against their exact selectable catalogue profiles. It adds regression coverage, but **does not add new equipment aliases**, because each apparent match either omits a catalogue rule keyword or contradicts a weapon characteristic.

**Warboss (three repeated selections).** The ALN `Fling' kustom` numeric profile (A4 / BS5+ / S4 / AP0 / D1) matches the Warboss `Kustom Shoota` numeric characteristics, but ALN lists only Rapid Fire 2 while the catalogue also grants Lethal Hits. The ALN `Kikoup' kustom` is A6 / WS2+ / S8 / AP-2 / D2; the Warboss `Kustom Choppa` is A6 / WS2+ / S7 / AP-2 / D2 and carries Cleave 2. Neither line receives an alias. The three Warboss cards remain blocked independently by their T5-versus-T6 model mismatch.

**Boyz (three repeated selections).** The ordinary Boy's `Fling'` numeric profile matches `Shoota`, but the catalogue adds Lethal Hits absent from the ALN row. `Kikoup'` is S4 while the selectable Boy `Choppa` is S5. `Kalibr'` is marked Pistolet by ALN, while the catalogue Slugga has Close-quarters and Lethal Hits. The Boss Nob's `Gros kikoup'` and `Pince énergetik'` are also left unmapped; the existing Boss Nob W2-versus-Nob W3 composition mismatch remains the primary model blocker. No generic Boyz equipment alias is added.

**Mozrog Skragbad.** The ALN `Fuzi kikogn'` profile has D3 attacks where the catalogue `Thump Gun` has 3. `Etripeur` has A6 / WS2+ / S7 / AP-1 / D3, which matches neither the catalogue Gutrippa Standard (S9 / AP-2 / D2) nor Hunter profile (S12 / AP-2 / D6+1). `Mâchoires de Gros Krok'` has the same numeric characteristics as catalogue `Big Chompa's Jaws`, but the ALN row grants Devastating Wounds and the catalogue weapon instead carries Anti-Monster 3+ and Anti-Vehicle 3+. The keyword difference prevents an alias despite the numerical match. Mozrog also remains blocked on T8 / W8 versus catalogue T9 / W10.

The integration regression checks these exact source/catalogue differences and asserts that no faction-wide equipment aliases are silently introduced for these labels. Candidate name similarity and partial numerical agreement are not treated as proof of a complete rules match.
### Boyz and Gretchin: model-level composition conflicts

The three `Boyz` selections each contain ordinary `Boyz` and a named `Boss Nob` profile. The scoped model aliases now map `Boyz` → `Boy` and `Boss Nob` → `Nob`. This resolves the ordinary Boy profile but exposes the Boss Nob mismatch: ALN gives the Nob W2, while the pinned catalogue Nob has W3. The three selections remain blocked on that explicit model-profile conflict.

The two `Gretchins avec Fouettard` selections similarly map the ALN `Gretchins` model row to the selectable catalogue `Gretchin` model. That comparison exposes two differences: ALN Sv7+ / OC2 versus catalogue Sv6+ / OC1. The accompanying `Fouettard` row still has no matching model in the Gretchin unit's selectable Models group; the standalone Runtherd entry is not a selectable member of that unit, so no Runtherd model is fabricated or imported into its composition.

Regression tests now assert the Boss Nob W2-versus-W3 mismatch on all three Boyz cards, and the Gretchin Sv/OC mismatch plus the unresolved Fouettard composition on both Gretchin cards. These are identity aliases only; they do not supply missing models or waive catalogue profile requirements.
### Warboss: translated model identity and profile conflict

The Cocotier62 roster expands `[3X] Boss de Guerre` into three separate Warboss selections. The unit name already routes to the catalogue's `Warboss` selection, but ALN also uses `Boss de Guerre` as the display label of its single model-profile row. The faction-scoped model alias now maps that row to `Warboss`, allowing the resolver to compare the actual profiles: ALN T5 versus catalogue T6. All three selections remain blocked with an explicit model-profile conflict; the alias only identifies the candidate and does not override the mismatch.

The integration regression checks the three reports individually and asserts the source and catalogue Endurance values. No equipment mapping is inferred from this model-name alias.
### Killa Kans: explicit model statline and composite wargear blocker

The Cocotier62 roster's `Boit'kitu (3)` selection contains three identical models. ALN provides a single model-profile row whose display label falls back to the unit name, so the scoped model alias `Boit'kitu` → `Killa Kan` now identifies the catalogue model directly. The ALN profile is T6 / W5; the pinned `Killa Kan` profile is T7 / W5. The resolver therefore reports a concrete model-profile conflict instead of leaving the identity unresolved. The selection remains blocked.

The equipment audit is independent of that statline conflict. `Pince de Boit'` → `Kan klaw` remains profile-verified (A3 / WS4+ / S8 / AP-2 / D3). However, the Killa Kan's mandatory Wargear 1 choice is a composite parent containing both `Kan Blasta` and `Kan klaw`. The source `Fling' de Boit'` (A3 / BS4+ / S5 / AP0 / D1) does not match any of the three catalogue Kan Blasta firing profiles; in particular, Point Blank has BS N/A and AP-1. `Lance-rokettes` (D3 / BS4+ / S9 / AP-2 / D3) has no selectable counterpart in this composite. No aliases are added for either gun, and the verified claw alias is not treated as proof of the complete loadout.

This test now checks the explicit T6-versus-T7 model conflict for the Killa Kan. The existing profile comparison for `Pince de Boit'` remains a vocabulary-only proof and does not override the statline or mandatory composite-choice constraints.
### Squighog Boyz: model identity and equipment audit

The Cocotier62 list contains three repeated four-model Squighog Boyz selections. Each expands to three `Squighog Boy` models (ALN T7 / W3) and one `Nob on Smasha Squig` model (ALN T7 / W4). The pinned catalogue has the matching named model entries and matching W characteristics, but both catalogue models have T6. The Orks model aliases now expose those precise candidate identities (`Boyz sur Squigliers` → `Squighog Boy`; `Nob sur Squig Krazeur` → `Nob on Smasha Squig`) so the resolver reports the actual T7-versus-T6 profile conflicts. All three units remain blocked; the aliases do not override the statline check.

The weapon audit does not add further equipment aliases:

- `Armes de grot de selle` matches the `Saddlegit's Shiv` profile, and `Mâchoires de Squiglier` matches `Squig's Jaws`; both already have faction-scoped vocabulary aliases.
- `Kipik'` has ranged and melee source rows. Its ranged row agrees with the catalogue `Stikka`, and the numeric melee characteristics also agree, but the ALN melee row includes the `Lance` keyword while the catalogue Stikka does not. A name-only or numeric-only mapping would discard a real rules difference, so `Kipik'` remains unmapped.
- `Kalibr'` shares the Slugga's numeric ranged characteristics, but the ALN row is marked `Pistolet` while the catalogue Slugga carries different keywords. No alias is added.
- `Gros kikoup'` has Strength 6, whereas the catalogue `Big Choppa` has Strength 7. It remains unmapped.
- `Squig-bombe` is not a selectable equipment entry in the pinned Squighog Boyz unit; `Bomb Squig` appears as an ability profile. It is not converted into a fabricated equipment selection.

The integration regression checks both model identity conflicts and the weapon-profile evidence above. This keeps the three repeated units blocked even though several of their individual weapon names look familiar.
## Current Orks result and verification

Across the twenty-six resolver-tested pure public lists, the fixture-specific outcomes are:

| Public list | ALN points (source metadata only) | Selections / models | Ready |
|---|---:|---:|---:|
| Vulkan48 | footer 1,980 | 15 / 69 | 13/15 |
| Cocotier62 | footer 1,960 | 21 / 94 | 1/21 |
| Killmut | heading 2,000 / footer 2,015 | 18 / 59 | 13/18 |
| Bilhobbit | heading 2,000 / footer 1,990 | 15 / 94 | 12/15 |
| Kaos | heading 2,000 / footer 1,990 | 15 / 73 | 10/15 |
| Gabou51 | footer 2,000 | 19 / 118 | 0/19 |
| AVOIR | footer 2,000 | 18 / 94 | 0/18 |
| Zinzi | footer 2,000 | 17 / 54 | 14/17 |
| Tof72 | heading 2,000 / footer 1,930 | 15 / 95 | 12/15 |
| Aldakir | heading 2,000 / footer 1,840 | 18 / 103 | 0/18 |
| Petouman | heading 2,000 / footer 1,995 | 17 / 109 | 0/17 |
| Fina27 | heading 2,000 / footer 1,985 | 16 / 75 | 7/16 |
| BobShink | heading / footer 2,000 | 18 / 73 | 0/18 |
| Avactor | heading / footer 2,000 | 22 / 90 | 0/22 |
| Perceval34Ch218 | footer 1,990 | 17 / 61 | Battlewagon verified; Kill Rig blocked |
| Cetac | heading 2,000 / footer 1,925 | 15 / 77 | 10/15 |
| Angmar | footer 2,000 | 14 / 26 | 11/14 |
| Cylindrique | heading 2,000 / footer 1,995 | 18 / 84 | 15/18 |
| Timplaw | heading 2,000 / footer 1,840 (160 remaining) | 18 / 63 | 17/18 |
| Adi | heading / footer 2,000 | 16 / 76 | 13/16 |
| Unitqc2 | heading 2,000 / footer 2,160 | 16 / 75 | 10/16 |
| Shagrath | heading / footer 2,000 | 17 / 71 | 0/17 |
| Babork Dread Mob | heading 2,000 / footer 1,915 | 12 / 84 | 1/12 |
| Babork Alpageur | heading / footer 2,000 | 18 / 72 | 0/18 |
| UltraNours | heading 2,000 / footer 600 (1,400 remaining) | 7 / 35 | 1/7 |
| Ghorat | heading / footer 2,000 | 16 / 76 | 14/16 |

Killmut's 13/18 ready result is intentionally partial: it does not certify the full 18-card roster. Its 2,000-point heading / 2,015-point footer mismatch remains a source-side metadata discrepancy, not an input to resolution or export. Bilhobbit's and Kaos's 2,000-point headings / 1,990-point footers are also retained as source metadata only.

Each roster tests a distinct source layout and set of Orks unit families. Readiness is counted by expanded ALN selection, not just distinct unit name. The twenty-six results are fixture-specific and do not declare the entire faction complete.

### Twenty-sixth Orks source: Ghorat Equipe 2026 resolver audit

The public [Orks : Equipe 2026 list by Ghorat](https://40k.armylistnetwork.com/liste-2093604-equipe_2026.html) is archived as tests/fixtures/aln-orks-ghorat-2093604-equipe-2026.html. The ALN footer records **2,000 points / 76 models / 16 units**. The page displays **14 physical card rows**; two [2X] markers (Boyz Alpagueurs and Gretchins) expand into four independent selections, yielding **16 selections / 76 models**. No point values are written to ROSZ.

Against pinned Orks catalogue revision 10602, **14/16 expanded selections are ready**, covering **65 models**. Two selections remain blocked: Kommandos and Kariol' Kichass'. The other fourteen ready selections are Ghazghkull Thraka, Boss Snikrot, Nazdreg, Boss de Guerre en Méga-armure, Boss Dresseur sur Squigosaure, Trike Morkitu, both Boyz Alpagueurs cards, Chokboyz, both Gretchins cards, both Méganobz cards and Motards de guerre.

| ALN selection | Candidate catalogue entry | Result |
|---|---|---|
| Ghazghkull Thraka | Ghazghkull Thraka | Ready: 1 model |
| Boss Snikrot | Boss Snikrot | Ready: 1 model |
| Nazdreg | Nazdreg | Ready: 1 model |
| Boss de Guerre en Méga-armure | Warboss in Mega Armour | Ready: 1 model |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | Ready: 1 model |
| Trike Morkitu | Deffkilla Wartrike | Ready: 1 model |
| Boyz Alpagueurs (two expanded cards) | Beast Snagga Boyz | Both ready: 10 models each, with nine Boyz Alpagueurs + one Nob Alpagueur |
| Chokboyz (5) | Stormboyz | Ready: five models; four Chokboyz + one Boss Nob |
| Gretchins (two expanded cards) | Gretchin | Both ready: 10 models each |
| Kommandos (10) | Kommandos | Blocked: mixed mutually exclusive Wargear groups and catalogue max-one constraints |
| Méganobz (6) | Meganobz | Ready: six models |
| Méganobz (5) | Meganobz | Ready: five models |
| Motards de guerre (3) | Warbikers | Ready: three models, including named Boss Nob equipment |
| Kariol' Kichass' | Kill Rig | Blocked: conditional anti-MONSTER/VEHICLE charge and Overwatch effect on Kanon kipik' is absent from pinned Stikka Kannon profile |

### Exact remaining blockers

**Kommandos.** The source has a named Boss Nob, but the aggregate loadout includes mutually exclusive catalogue choices across two separate groups without identifying which individual models carry the options. In Wargear 1 the source inventory has None x5, Burna x1, Kustom Shoota x2 and Rokkit Launcha x1. Wargear 2 mixes Breacha Ram, Slugga x1, Choppas and Slugga x8. A cross-group bearer allocation is not stated by ALN and is not inferred. The catalogue's Wargear 1 maximum-one constraint fails at four selections, and Wargear 2 maximum-one fails at two selections. The unit stays blocked rather than flattening aggregate counts into a fabricated legal loadout.

**Kariol' Kichass' -> Kill Rig.** The root and one model resolve, and the source weapon inventory otherwise maps to candidate Kill Rig profiles. However, the ALN Kanon kipik' has a conditional anti-MONSTER/VEHICLE charge and Overwatch effect that is absent from the pinned catalogue's Stikka Kannon profile. This is a real effect-profile mismatch; the card remains blocked until the catalogue can represent the source rule exactly.

The parser regression preserves 14 physical card rows and 16 expanded selections / 76 models; both Seigneur de Guerre and [2X] markers; both repeated Boyz Alpagueurs and Gretchins selections; named Nob Alpagueur, Boss Nob and Motards Boss Nob equipment; Chokboyz / Kommandos / Motards compositions; two distinct Méganobz squad sizes (6 and 5); and the full Kariol' Kichass' five-weapon inventory.

The resolver regression locks the exact fourteen ready selections / 65 approved models and the two blockers (Kommandos and Kariol' Kichass'). A diagnostic partial ROSZ contains exactly fourteen verified selections and is reopened against the pinned catalogue root/revision; it is checked for any cost element, pts field or points-total attribute. The complete 16-selection roster remains rejected.

Converter workflow [#53216097404](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53216097404) passed **598/598 tests, 0 failed, 0 skipped**, and independent faction catalogue audit [#53216097475](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53216097475) succeeded on code/test commit f3b7bf56cb900e880604b1a8449913707413270f. Source fixture and integration tests are tests/fixtures/aln-orks-ghorat-2093604-equipe-2026.html, tests/orks-ghorat-twenty-sixth-parser.integration.test.js and tests/orks-ghorat-twenty-sixth-resolver.integration.test.js.


### Twenty-fifth Orks source: UltraNours V11 resolver audit

The public [Orks : V11 list by UltraNours](https://40k.armylistnetwork.com/liste-2023281-v11.html) is archived as `tests/fixtures/aln-orks-ultranours-2023281-v11.html`. The heading advertises **2,000 points**, but the live ALN footer records **600 points / 35 models / 7 units**, with **1,400 points remaining**. The parser reads the footer total while retaining the 2,000-point heading and a mismatch warning. All seven physical cards remain separate: Mozrog Skragbad, Zodgrod Wortsnagga, two Boss de Guerre, two Boyz cards and Gretchins avec Fouettard (11). The second Boss de Guerre card has `[Plus de Dakka !] Tromblon Ratich'`; the second Boyz card has `[Plus de Dakka !] Fling' Kitu Kibrill'`.

Against pinned Orks catalogue revision 10602, **all 7 selections have candidate roots and 1/7 is ready**. Zodgrod Wortsnagga is the only approved selection. Six cards remain blocked: Mozrog Skragbad; both Boss de Guerre; both Boyz; and Gretchins avec Fouettard. The source total is retained as metadata only and never serialized to ROSZ.

| ALN selection | Candidate catalogue entry | Blocking evidence |
|---|---|---|
| Mozrog Skragbad | Mozrog Skragbad | Source T8 / W8 / Sv3+ / 4++ conflicts with catalogue T9 / W10 / Sv3+ / 4+. Fuzi kikogn', Étripeur and Mâchoires de Gros Krok' have no matching catalogue model equipment options. |
| Zodgrod Wortsnagga | Zodgrod Wortsnagga | **Ready: 1 selection / 1 model.** |
| Boss de Guerre (first card) | Warboss | Source T5 / W6 / Sv4+ / 5++ conflicts with catalogue T6 / W6 / Sv4+ / 5+. Fling' kustom and Kikoup' kustom have no matching catalogue equipment options. |
| Boss de Guerre (second card) | Warboss | Same model-profile and weapon blockers as the first card, plus the `[Plus de Dakka !] Tromblon Ratich'` enhancement does not resolve. |
| Boyz (first card, 10 models) | Boyz | Nine ordinary Boy models resolve, but Boss Nob source W2 conflicts with catalogue W3, its named equipment has no unique catalogue bearer, Boy equipment is unmatched, and the catalogue Models minimum of ten fails with nine resolved models. |
| Boyz (second card, 10 models) | Boyz | Same Boss Nob W2/W3 and model-specific equipment blockers; the second card also has an ambiguous enhancement `[Plus de Dakka !] Fling' Kitu Kibrill'`. The Models minimum fails with nine resolved Boy models. |
| Gretchins avec Fouettard (11) | Gretchin | Source Gretchins Sv7+ / OC2 conflicts with catalogue Sv6+ / OC1. Fouettard has no unique catalogue child-model match; its named equipment cannot be assigned uniquely and additional options remain unmatched. |

The parser regression verifies the exact seven-card sequence / 35-model total, both repeated Boss de Guerre and Boyz entries, both distinct enhancement labels, the two Boyz compositions (nine Boyz + one Boss Nob), Boss Nob model-specific equipment, and the Gretchins (10) + Fouettard (1) split with Fouettard's Kalibr' / Klak'grot equipment. It also checks that the parser preserves the 2,000-point title, reads the 600-point footer and emits a warning containing both values.

The resolver regression locks the exact ready set to **Zodgrod Wortsnagga only** and the six blocked selections to Mozrog Skragbad, both Boss de Guerre cards, both Boyz cards and Gretchins avec Fouettard. All seven selections have a candidate catalogue root; none is silently marked ready by a similar name. The diagnostic partial ROSZ contains exactly one Zodgrod selection / one model, is reopened against the pinned Orks catalogue root/revision, and is checked for any `<cost` element, `name="pts"` field or points-total attribute. The full seven-card roster remains rejected.

Converter workflow [#53215333802](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53215333802) passed **596/596 tests, 0 failed, 0 skipped**, and independent faction catalogue audit [#53215333776](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53215333776) succeeded on code/test commit `1dcbe25ee3c20c3519c82c69b5cc1e3bf033ab89`. Source fixture and integration tests are `tests/fixtures/aln-orks-ultranours-2023281-v11.html`, `tests/orks-ultranours-twenty-fifth-parser.integration.test.js` and `tests/orks-ultranours-twenty-fifth-resolver.integration.test.js`.


### Twenty-fourth Orks source: Babork Alpageur resolver audit

The public [Alpageur V11 list by Babork](https://40k.armylistnetwork.com/liste-2022677-alpageur_v11.html) is archived as `tests/fixtures/aln-orks-babork-2022677-alpageur-v11.html`. The source footer records **2,000 points / 72 models / 18 army units** and the fixture preserves all 18 physical card rows. Repeated entries remain separate: two Boss Dresseur cards with distinct enhancements, three Boyz Alpagueurs cards, two Kass'Tanks cards and two Boyz sur Squigliers cards. Kopters d'la Mort remains a three-model card. The source also contains Mozrog Skragbad, Kariol' Kitu and Chariot d'guerre.

Against pinned Orks catalogue revision 10602, **15/18 selections have a candidate root but 0/18 are ready**. Three selections return `unit_not_found`: Zarboy, Kariol' Kitu and Chariot d'guerre. The other fifteen remain blocked by exact profile mismatches, unmatched or ambiguous weapon choices, enhancement mapping failures, or unresolved named-model composition.

| ALN selection | Candidate catalogue entry | Blocking evidence |
|---|---|---|
| Mozrog Skragbad | Mozrog Skragbad | ALN profile M10 / T8 / Sv3+ / W8 / 4++ conflicts with catalogue M10" / T9 / Sv3+ / W10 / 4+. Three named weapon options do not match catalogue model equipment; the model count does not reconcile. |
| Wazdakka Gutsmek | Wazdakka Gutsmek | A source equipment option has no matching catalogue choice. |
| Boss Dresseur (two cards) | Beastboss | Each ALN profile is M6 / T5 / Sv4+ / W6 / 5++, while the catalogue is M6" / T6 / Sv4+ / W6 / 5+. Each card also carries an enhancement that does not resolve, three unmatched equipment options and an unreconciled model count. |
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | ALN weapon profile conflicts with the named catalogue option. |
| Mek | Mek | Two ALN weapon profiles conflict with their named catalogue options. |
| Zarboy | No unique root | `unit_not_found`. |
| Boyz Alpagueurs (three cards) | Beast Snagga Boyz | Each card resolves nine Beast Snagga Boyz, but Nob Alpagueur has no unique catalogue model match; model-specific equipment cannot be assigned uniquely; Beast Snagga Boy equipment remains unmatched; catalogue Models minimum of ten fails with nine resolved models. |
| Gretchins (10) | Gretchin | Source profile Sv7+ / OC2 conflicts with catalogue Sv6+ / OC1; equipment and model-count reconciliation remain unresolved. |
| Kass'Tanks (two cards) | Tankbustas | Boss Nob source W2 conflicts with catalogue W3; model-specific equipment and Tankbusta weapon options remain unresolved; the minimum-six Models group fails with only five resolved models. An equipment row also remains ambiguous. |
| Boyz sur Squigliers (two cards) | Squighog Boyz | Both Boyz sur Squigliers and Nob sur Squig Krazeur source profiles have T7 versus catalogue T6; named-model equipment and additional weapon options remain unresolved. |
| Kariol' Kitu | No unique root | `unit_not_found`. |
| Kopters d'la Mort (3) | Deffkoptas | Two ALN weapon profiles conflict with named catalogue options, and Kalibr' remains undefined / ambiguous. |
| Chariot d'guerre | No unique root | `unit_not_found`. |

The parser regression verifies the exact 18-card order / 72-model total, both different Boss Dresseur enhancements, all three Boyz Alpagueurs model splits (nine Boyz plus one Nob each), the two Kass'Tanks and two Boyz sur Squigliers cards, Mozrog's T8 / W8 profile and weapons, Kariol' Kitu and Chariot d'guerre weapon profiles, and the three Kopters d'la Mort weapon profiles.

The resolver regression explicitly asserts **15 matched-but-blocked selections**, **three unmatched selections** (Zarboy, Kariol' Kitu and Chariot d'guerre), no ready reports, and an empty `resolvedUnits` array. The complete roster is rejected and **no partial ROSZ is generated**, because no selection is approved.

Converter workflow [#53206673550](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53206673550) passed **594/594 tests, 0 failed, 0 skipped**, and independent faction catalogue audit [#53206673448](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53206673448) succeeded on code/test commit `cb7129170ebc0081be99557ba9b5aa5be2ffaa4f`. Source fixture and integration tests are `tests/fixtures/aln-orks-babork-2022677-alpageur-v11.html`, `tests/orks-babork-alpageur-twenty-fourth-parser.integration.test.js` and `tests/orks-babork-alpageur-twenty-fourth-resolver.integration.test.js`.


### Twenty-third Orks source: Babork Dread Mob resolver audit

The public [Dread Mob V11 list by Babork](https://40k.armylistnetwork.com/liste-2023462-dread_mob_v11.html) is archived as `tests/fixtures/aln-orks-babork-2023462-dread-mob-v11.html`. The heading advertises **2,000 points**, while the ALN footer records **1,915 points / 84 models / 12 units**, leaving 85 points. All 12 physical rows are preserved separately: Ghazghkull Thraka (2), Zodgrod Wortsnagga, Bigboss, Bizarboy, Médiko, Mek, Boyz (10), Boyz (16), Boyz (20), Gretchins (20), Gretchins (10), and Krabouilleur.

Against pinned Orks catalogue revision 10602, **10/12 selections have a candidate root and 1/12 is ready**. Zodgrod Wortsnagga is the sole ready selection and represents one model. Nine matched-root cards remain blocked by measured profile, equipment or catalogue composition conflicts. Bizarboy and Médiko each report `unit_not_found`; no lookalike character is substituted.

| ALN selection | Candidate catalogue entry | Blocking evidence |
|---|---|---|
| Ghazghkull Thraka (2) | Ghazghkull Thraka | Source Ghazghkull profile M5 / T6 / Sv2+ / W10 / 4++ conflicts with catalogue M8" / T10 / Sv2+ / W16 / 4+. Makari has no unique child-model match; named Makari equipment and catalogue model-count constraints remain unresolved. |
| Zodgrod Wortsnagga | Zodgrod Wortsnagga | **Ready: 1 selection / 1 model.** |
| Bigboss | Big Mek | Candidate root matched, but its source equipment has no matching catalogue equipment option. |
| Bizarboy | No unique root | `unit_not_found`; no top-level catalogue entry is selected. |
| Médiko | No unique root | `unit_not_found`; no top-level catalogue entry is selected. |
| Mek | Mek | Two ALN weapon profiles conflict with the named catalogue options. |
| Boyz (10) | Boyz | Nine ordinary Boyz are identified; the Boss Nob profile W2 conflicts with catalogue W3, its named equipment does not resolve uniquely, and the catalogue Models group minimum of ten fails with nine resolved models. |
| Boyz (16) | Boyz | Fifteen ordinary Boyz are identified; Boss Nob profile W2 conflicts with catalogue W3 and its model-specific loadout remains unresolved. |
| Boyz (20) | Boyz | Nineteen ordinary Boyz are identified; Boss Nob profile W2 conflicts with catalogue W3, while the catalogue Boy maximum of 18 is exceeded by the 19 resolved Boy models. |
| Gretchins (20) | Gretchin | Source profile Sv7+ / OC2 conflicts with catalogue Sv6+ / OC1; model count cannot be verified against the catalogue after the profile mismatch. |
| Gretchins (10) | Gretchin | Same Sv7+ / OC2 versus Sv6+ / OC1 conflict, plus unmatched model equipment. |
| Krabouilleur | Stompa | Unit root and model are identified, but five equipment options do not match catalogue choices; Big shoota's composite child quantity cannot determine a unique parent-selection count, and Wargear 1 minimum-one constraint fails. |

The parser regression preserves the exact 12-card order, the 84-model total, Ghazghkull + Makari as a two-profile composition, Boyz model splits of 9+1 / 15+1 / 19+1, the 20- and 10-model Gretchins cards, and the Krabouilleur's **30-wound profile and eight weapon profiles**. It also retains the mismatch between the 2,000-point title and the 1,915-point footer as a parser warning/source metadata, not as an export value.

The resolver regression locks the exact readiness set: only Zodgrod Wortsnagga is ready; the other eleven selections remain blocked, with Bizarboy and Médiko explicitly marked `unit_not_found`. A diagnostic partial ROSZ is built with exactly one selection / one model. It is reopened and checked for the absence of any `<cost` element, `name="pts"` field or points-total attribute. The full 12-card roster remains rejected.

Converter workflow [#53205806861](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53205806861) passed **592/592 tests, 0 failed, 0 skipped**, and independent faction catalogue audit [#53205806868](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53205806868) succeeded on code/test commit `53e3d7c77b4a5d549946e5c2053448e520a8a87e`. Source fixture and tests are `tests/fixtures/aln-orks-babork-2023462-dread-mob-v11.html`, `tests/orks-babork-dread-mob-twenty-third-parser.integration.test.js` and `tests/orks-babork-dread-mob-twenty-third-resolver.integration.test.js`.


### Twenty-second Orks source: Shagrath resolver audit

The public [Orks : V11 list by Shagrath](https://40k.armylistnetwork.com/liste-2026204-v11.html) is archived as `tests/fixtures/aln-orks-shagrath-2026204-v11.html`. The source page shows **2,000 points / 71 models / 17 units** and 17 separate physical card rows. It includes a two-model Ghazghkull Thraka + Makari selection, three separate Boss Dresseur cards, three Boyz Alpagueurs cards and three Kariol' Kitu cards. All duplicate rows remain separate parser selections; no points are written to ROSZ.

Against pinned Orks catalogue revision 10602, **13 of the 17 selections have a candidate top-level catalogue root, but 0/17 are ready**. Four selections have no unique root: all three Kariol' Kitu cards and Chariot d'guerre. The thirteen candidate-root cards are all blocked by source/catalogue profile or equipment differences, unresolved named models, or catalogue composition constraints.

| ALN selection | Candidate catalogue entry | Blocking evidence |
|---|---|---|
| Ghazghkull Thraka (2) | Ghazghkull Thraka | Source Ghazghkull profile M5 / T6 / Sv2+ / W10 / 4++ conflicts with catalogue M8" / T10 / Sv2+ / W16 / 4+. Makari has no unique child-model match; Kipik de Makari, Rugissement de Mork and Pince de Gork remain unmatched. |
| Wazdakka Gutsmek | Wazdakka Gutsmek | `Masse filante et flammes d'échappement` has no exact catalogue equipment option. |
| Boss Dresseur (three separate cards) | Beastboss | Each ALN Boss Dresseur is T5 / Sv4+ / W6 / 5++ while the catalogue model is T6 / Sv4+ / W6 / 5+. Fling', Kikoup' de Dresseur and Pince d'Alpagueur do not resolve to unique catalogue options. All three remain blocked independently. |
| Boss Dresseur sur Squigosaure | Beastboss on Squigosaur | Source T8 / W8 / 5++ conflicts with catalogue T9 / W10 / 5++; Kalibr', Kikoup' de Dresseur and Mâchoires de Squigosaure remain unmatched. The enhancement is also not resolved. |
| Boyz (10) | Boyz | The nine ordinary Boyz are not enough to satisfy the pinned Models group's minimum of ten when the Boss Nob remains unresolved. Source Boss Nob W2 conflicts with catalogue W3, its four named weapons do not select a unique model loadout, and ordinary Boyz Kikoup' has no exact equipment option. |
| Boyz Alpagueurs (three separate cards) | Beast Snagga Boyz | Each row contains nine Beast Snagga Boyz and a named Nob Alpagueur. The Nob Alpagueur has no unique catalogue model match, and its Kalibr' / Sékateur énergétik' loadout remains unresolved. The ordinary Beast Snagga Boy Kikoup' also has no exact catalogue option. The catalogue's minimum-ten model group remains unsatisfied by the nine resolved ordinary models. |
| Gretchins (11) | Gretchin | Source profile Sv7+ / OC2 conflicts with catalogue Sv6+ / OC1. Pétoire and Arme de corps à corps are unmatched. |
| Nobz (5) | Nobz | Source Nob profile W2 conflicts with catalogue W3. Kalibr', Gros kikoup' and Pince énergetik' have no matching catalogue options. |
| Boyz sur Squigliers (4) | Squighog Boyz | Source rider T7 conflicts with catalogue T6 for both Boyz sur Squigliers and Nob sur Squig Krazeur; model-specific and unit equipment remains unresolved, including Mâchoires de Squiglier and Squig-bombe. |
| Kariol' Kitu (three separate cards) | No unique root | Each physical card reports `unit_not_found`; no top-level catalogue entry is selected by the resolver. |
| Chariot d'guerre | No unique root | The physical card reports `unit_not_found`; no top-level catalogue entry is selected by the resolver. |

The parser test preserves all 17 card rows / 71 models, the [Seigneur de Guerre] label, Ghazghkull and Makari as distinct model profiles, the nine Boyz + Boss Nob split and the named Nob Alpagueur equipment on each of the three repeated cards. The resolver test explicitly distinguishes the **13 matched-but-blocked** reports from the **four unit_not_found** reports. It asserts that no report is ready and that `resolvedUnits` is empty, so this source cannot accidentally produce even a partial ROSZ.

With zero approved selections, complete export is rejected and **no partial ROSZ is generated**. No aliases are introduced in this pass: similar translated names are not enough to override profile mismatches or resolve model ownership. ALN's CC BY-NC-SA 3.0 source notice is preserved in the fixture and source index.

Converter workflow [#53204768883](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53204768883) passed **590/590 tests, 0 failed, 0 skipped**, and independent faction catalogue audit [#53204768889](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53204768889) succeeded on code/test commit `63f58c2b73230b716bd98289ebc6daf2d8560dd1`. The source and integration tests are `tests/fixtures/aln-orks-shagrath-2026204-v11.html`, `tests/orks-shagrath-twenty-second-parser.integration.test.js` and `tests/orks-shagrath-twenty-second-resolver.integration.test.js`.


### Nineteenth Orks source: Timplaw resolver audit

The public [Les Orks list by Timplaw](https://40k.armylistnetwork.com/liste-2082121-les_orks.html) is archived as `tests/fixtures/aln-orks-timplaw-2082121-les-orks.html`. Its page heading advertises 2,000 points, while the actual footer reports **1,840 points / 63 models / 14 ALN units**, with 160 points remaining. The parser preserves 18 distinct physical card rows, including three separate Boyz cards and the attached Warboss in Mega Armour card. Against pinned Orks catalogue revision 10602, the resolver reports **17/18 ready**, covering 62 models. The only blocker is the Deff Dread: source Karbonizeur AP-1 conflicts with catalogue Skorcha AP0, and the single source Gros fling' row matches Big shoota but is ambiguous between the Deff Dread's two selectable Wargear groups. The exact-fingerprint Squighog Boyz configuration maps both Kipik' profiles to Stikka and assigns the three unit-level Gueule de Squig weapons to the three Squighog Boy models, preserving the Nob's separately named loadout. A point-free diagnostic partial ROSZ contains exactly seventeen selections; the complete eighteen-card source remains rejected. Full evidence and CI are maintained in [the Timplaw catalogue audit](orks-timplaw-nineteenth-catalogue-audit.md).

### Twentieth Orks source: Adi resolver audit

The public [11/12/2026 Orks list by Adi](https://40k.armylistnetwork.com/liste-2116839-11_12_2026.html) is archived as `tests/fixtures/aln-orks-adi-2116839-11-12-2026-v11.html`. The actual ALN footer records **2,000 points / 76 models / 12 army units**, while the parser preserves all **16 physical card rows / 76 models**: three Gretchins, two Kass'Tanks, two Appui Meks, two Nobz, and the separately displayed attached Leaders. Against pinned Orks catalogue revision 10602, the resolver reports **13/16 ready**, covering 73 models.

The ready cards include both Kass'Tanks and both Nobz selections. Each Kass'Tanks card is resolved as five Tankbustas plus one Boss Nob; the five ordinary models carry Busta Rokkit Launcha + Gitstikka, the once-per-unit `Rokette Pulsor` maps to the Pulsa Rokkit composite, and the named Nob retains two Rokkit Pistols plus a Choppa. Each five-model Nobz card selects the exact `Kombi-rokkit, Kustom Krumpa` catalogue parent. The Kopters d'la Mort card resolves all three Deffkoptas using the exact Choppas / Rokkit launcha / Slugga / Spinnin' blades composite. The new `Lance-rokettes` firing-mode mapping is restricted to Adi's exact title / 16-selection / 76-model fingerprint, preventing changes to older Deffkopta fixtures.

Three selections remain blocked: both Appui Mek cards because ALN `Outils de Gros Mek` is S4 while catalogue `Mek's Toolz` is S5; and the attached Gros Mek because the source `Méga-klateur kustom` is BS5+ / D6 while the closest catalogue `Kustom mega-blasta` is BS4+ / D3. The Boss de Guerre unmatched enhancement and Frimeurs ambiguous enhancement remain visible non-blocking notes. A point-free diagnostic partial ROSZ contains exactly the thirteen approved selections; the complete 16-card roster remains rejected.

The new source-specific alias rules do not relax catalogue constraints or modify earlier rosters. Converter workflow [#53191163873](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53191163873) passed **586/586 tests, 0 failed, 0 skipped**, and the independent faction catalogue audit [#53191163930](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53191163930) succeeded on code/test commit `550135146fea5ba074defecbca3e1358ab59d1e9`. Full parser/resolver evidence is documented in [the Adi catalogue audit](orks-adi-twentieth-catalogue-audit.md).

### Twenty-first Orks source: Unitqc2 resolver audit

The public [2000 - Orks list by Unitqc2](https://40k.armylistnetwork.com/liste-2092984-2000_orks.html) is archived as `tests/fixtures/aln-orks-unitqc2-2092984-2000-orks.html`. The page heading advertises **2,000 points**, while the live ALN footer records **2,160 points / 75 models / 13 ALN army units**, or 160 points over the advertised limit. The parser retains all **15 physical card rows** and expands the `[2X] Gretchins` row into **16 separate selections / 75 models**. The mismatch between heading and footer is source metadata only; neither value is written to ROSZ.

Against pinned Orks catalogue revision 10602, the resolver reports **10/16 selections ready**, covering **50 models**. The ten approved selections are: Boss de Guerre → Warboss (1); both Mekadakka de gros mek cards → Big Mek Dakkarig (2 and 1); Chokboyz → Stormboyz (5, with four Stormboy models and one Nob); Frimeurs → Flash Gitz (10); both expanded Gretchins cards → Gretchin (10 each); Nazdreg (1); and both Boit'kitu cards → Killa Kans (4 and 6).

Six selections remain blocked:

| ALN selection | Candidate catalogue entry | Blocking evidence |
|---|---|---|
| Kamion | Trukk | The model/equipment resolution remains incomplete. Source rows include Double Gros Fling’, Lance-rokettes, Bélié pointu, Pince katrap' and Scie Kibuzz; no unverified equipment or parent-group assignment is forced. |
| Mek | Mek | ALN Outils de Gros Mek conflicts with the catalogue Mek's Toolz profile. |
| Kass'Tanks | Tankbustas | Rokette Pulsor has no matching selectable catalogue option in this source configuration, and the Boss Nob Wargear 2 quantities violate the catalogue's allowed selection constraints. |
| Gros Mek avec Kanon Shokk | Big Mek with Shokk Attack Gun | ALN Outils de Gros Mek conflicts with the catalogue Big Mek's Toolz profile. |
| Kommandos | Kommandos | Kalibr' is ambiguous between catalogue choices, and the aggregate equipment spans mutually exclusive Wargear groups without a source-backed model-by-model bearer allocation. |
| Méganobz | Meganobz | The unit root is identified, but model selection and the combination of Fling' kustom, Arme kombinée and Paire de Diskeuz' do not establish a unique legal catalogue loadout. |

Two enhancement ambiguities are retained as **non-blocking warnings** rather than silently assigned: `[Bande de Dreds] Bergé des Bot'` on the two-model Mekadakka de gros mek card, where the physical owner is not identifiable, and `[Bouzilleurs] Dakka Super Lux` on Frimeurs, where the exact bearer is likewise not proven. The core unit selections remain ready, but these notes are preserved for review.

The complete 16-selection roster is rejected by the export gate. The diagnostic partial ROSZ contains **exactly the ten resolver-approved selections**, is reopened against the pinned Orks catalogue root/revision, and is checked for the absence of `cost`, `pts` and total-points fields. No unit or roster costs are serialized. The resolver test also locks the exact ten-ready / six-blocked selection sets and the two non-blocking enhancement warnings so that future alias changes cannot silently promote uncertain cards.

The public ALN page carries the site's CC BY-NC-SA 3.0 notice; attribution and capture details are recorded in `tests/fixtures/ALN-SOURCES.md`. Converter workflow [#53203683029](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53203683029) passed **588/588 tests, 0 failed, 0 skipped**, and independent faction catalogue audit [#53203683017](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53203683017) succeeded on code/test commit `a1263d70dad4ab0fa971eb46dc792f5d88a7d62f`. Full source fixture and tests are `tests/orks-unitqc2-twenty-first-parser.integration.test.js` and `tests/orks-unitqc2-twenty-first-resolver.integration.test.js`.


### Fourth Orks source: Bilhobbit resolver audit

The fourth public source list, [Orcs V11 2000 by Bilhobbit](https://40k.armylistnetwork.com/liste-2098824-orcs_v11_2000.html), is archived as `tests/fixtures/aln-orks-bilhobbit-v11.html`. The real footer is **1,990 points / 94 models / 15 expanded selections**. The pinned Orks catalogue revision remains 10602. Detailed card-by-card evidence and CI records are maintained in [docs/orks-bilhobbit-catalogue-audit.md](orks-bilhobbit-catalogue-audit.md).

The roster now resolves **12/15 selections**:
- Ghazghkull Thraka: 1.
- Kamion: 2, each routed to Trukk.
- Frimeurs: 2, each routed to Flash Gitz with all three Fling' de luxe modes matched to Snazzgun.
- Méganobz: 1.
- Boyz: 2 of 4. The two 20-model cards resolve as 18 Boy + 2 Nob; the two 11-model cards remain blocked.
- Motards de guerre: 3, each routed to Warbikers with the aggregate Double Dakkafling' assigned to the two Warbiker models and the Boss Nob equipment kept separate.
- Kanonnière: 1, routed to Gunwagon.

**Boyz equipment evidence.** The source's two 20-model cards each contain 18 ordinary Boyz and two Boss Nob models. The source aggregate `Lance-rokettes (2)` is explicitly assigned to ordinary Boy models and maps to the exact catalogue Rokkit Launcha Blasta/Busta profiles. The named Nob's `Kombi-karbo` profiles match the two Kombi-skorcha modes, while `Pince énergetik'` matches Power Klaw; the catalogue offers the legal composite parent `Kombi-skorcha, Power Klaw`. The two 11-model cards each have one named Boss Nob with `Kombi-karbo`, `Kikoup' kustom` and `Pince énergetik'`. Those source profiles individually match Kombi-skorcha, Kustom Choppa and Power Klaw, but no single catalogue parent combines all three. Both 11-model cards therefore remain blocked rather than losing a weapon or selecting an illegal parent.

**Deffkopta equipment evidence.** The three-model Deffkopta card contains three copies each of Kalibr', Lance-rokettes, Kikoup' and Lames kitourn'. PR #25 adds only the unit-scoped `Kikoup' → Choppas` alias. Tests verify:
- `Kalibr'` matches Slugga, including Close-quarters and Lethal Hits.
- `Kikoup'` matches Choppas.
- `Lames kitourn'` matches Spinnin' blades, including Cleave 1 and Hazardous.
- `Lance-rokettes - Kiklat’` matches Rokkit launcha - Blasta, including Blast 2.
- `Lance-rokettes - Kikass` matches the catalogue Busta's numeric characteristics but not its Lethal Hits keyword, which is absent from the ALN profile.

The Deffkopta catalogue's two legal Wargear 1 parent bundles differ by Kustom mega-blasta versus Rokkit launcha; Kalibr'/Slugga and the two melee weapons are common to both. The Rokkit conflict means the parent cannot be selected safely. No Rokkit alias or parent choice is inferred, and the Deffkopta card remains blocked.

The full Bilhobbit roster is rejected by the export gate because three selections remain blocked. A deliberately partial diagnostic ROSZ containing only the twelve verified selections is reopened and checked for the pinned Orks catalogue root/revision and absence of point-cost nodes. It is not the full army and has not been manually imported into YellowScribe or Tabletop Simulator.

### Fifth Orks source: Kaos resolver audit

The fifth public source list, [The new waaagh!v11 by Kaos](https://40k.armylistnetwork.com/liste-2073152-the_new_waaagh_v11.html), is archived as `tests/fixtures/aln-orks-kaos-2073152-v11.html`. The actual footer is **1,990 points / 73 models / 12 army unit rows**. The parser expands the two Deffkopta rows and the attached leaders into **15 resolver selections**. Detailed profile and blocker evidence is in [docs/orks-kaos-catalogue-audit.md](orks-kaos-catalogue-audit.md).

The roster now resolves **10/15 selections**:
- Ghazghkull Thraka.
- Boss Snikrot.
- Wazdakka Gutsmek.
- Boyz (20 models).
- Kamion, routed to Trukk.
- Chokboyz, routed to Stormboyz after a scoped four-Kalibr assignment to the four ordinary Stormboy models.
- Frimeurs, routed to Flash Gitz.
- Gretchins.
- Boss de Guerre en Méga-armure, with its unmatched enhancement preserved as a note.
- Boss de Guerre, with both Kombi-karbo modes exactly matching the catalogue Kombi-skorcha profiles; its unsupported enhancement remains a note.

**Chokboyz evidence.** The source contains four ordinary Chokboyz and one named Boss Nob. The unit-level equipment row lists `Kalibr' (4)`, while the Boss Nob's `.figs` block separately lists `Kalibr'` and `Pince énergetik'`. PR #27 adds only the unit-scoped assignment of the aggregate four Kalibr' to the four Stormboy models. The named Nob loadout remains attached to the Nob. Source Kalibr' matches the pinned Slugga profile, and source Kikoup' matches the Stormboy Choppas profile. The permanent integration test checks the 4+1 model split, aggregate counts, named Nob loadout, weapon profiles and ready report.

**Five remaining blocked selections.**
- Gros Mek: source `Méga-klateur kustom` is A3 / BS5+ / S9 / AP-2 / D6 / Hazardous; pinned Big Mek Kustom mega-blasta option is A3 / BS4+ / S9 / AP-2 / D3 / Hazardous. Hit skill and damage differ.
- Kommandos: PR #28 adds unit-scoped aliases for Kalibr' → Slugga, Kikoup' → Choppas, Fling' kustom → Kustom Shoota, Krameur → Burna, Lance-rokettes → Rokkit Launcha and Bélié → Breacha Ram. The six aggregate equipment rows are routed to the nine Kommando models, while the named Boss Nob's separate .figs loadout remains on the Nob. Source/catalogue statlines and weapon keywords are covered by `tests/orks-kaos-kommandos.integration.test.js`. The full card remains blocked: the ALN equipment totals cannot be represented as one legal nine-model Wargear 1/Wargear 2 configuration; the source does not establish a safe cross-group bearer allocation, and the Wargear 2 counts include nine Kikoup' plus one Bélié for nine Kommando models.
- Méganobz: source `Paire de Diskeuz'` is A3 / WS4+ / S10 / AP-3 / D2 with `Jumelé`; catalogue Twin Killsaws is A3 / WS4+ / S10 / AP-2 / D3 with Twin-linked. AP and damage differ.
- Both three-model Deffkopta cards remain blocked. The source Rokkit Busta omits Lethal Hits present in the pinned catalogue; Kalibr', Kikoup' and Lames kitourn' cannot distinguish between the two legal Wargear 1 parent bundles.

The full Kaos roster is not export-ready, and no partial ROSZ is generated by its resolver audit. No source point value is written to ROSZ, and manual YellowScribe/TTS acceptance remains deferred.

CI for PR #26: converter workflow #52877525891 **524 passed, 0 failed, 0 skipped** and catalogue audit #52877525951 succeeded. CI for PR #27: converter workflow #52879207358 **528 passed, 0 failed, 0 skipped** and catalogue audit #52879207367 succeeded. PR #27 squash merge: `eb73064397025861405b68944f3b32415ba6c447`. CI for PR #28: converter workflow #52883445264 **530 passed, 0 failed, 0 skipped** and catalogue audit #52883445198 succeeded. PR #28 squash merge: `aefa4141ba5cbce0e8e560cfcd5e0bcb23919435`. PR #29 added keyword equivalence checks for the same Kommandos weapon profiles: converter workflow #52884293920 **530 passed, 0 failed, 0 skipped**; independent catalogue audit #52884293927 succeeded. PR #29 squash merge: `76881bf7bc4cc204e58bfe99842ae0f9c8338dbe`.

### Sixth Orks source: Gabou51 resolver audit

The sixth public source list, [Orks : 2000 points v11 by Gabou51](https://40k.armylistnetwork.com/liste-2043253-2000_points_v11.html), is archived as `tests/fixtures/aln-orks-gabou51-2043253-v11.html`. The source footer records **2,000 points / 118 models / 19 unit rows**. Detailed model/profile and equipment evidence is documented in [docs/orks-gabou51-catalogue-audit.md](orks-gabou51-catalogue-audit.md).

The parser preserves all 19 source rows, including three distinct 20-model Boyz cards and named-model `.figs` equipment. Against pinned Orks catalogue revision 10602, the resolver currently reports **0/19 ready and 19/19 blocked**. This is not a parser failure: the source rows and 118 models are preserved, but the catalogue does not currently represent the complete source composition without profile or parent conflicts.

**Seven selections have no unique complete top-level unit entry** under the current exact routing: Bizarboy, Boss de Guerre en Méga-armure, Chariot d'guerre, Gretchins, Boyz Alpagueurs and two Médiko cards. Some associated model names exist in the catalogue, but that does not prove a selectable unit-level entry or a legal full composition. Additional profile conflicts remain for Gretchins, Chariot d'guerre and Boyz Alpagueurs.

**Twelve selections have catalogue candidates but remain blocked by profile or composition evidence:**
- Two Boss de Guerre cards route to Warboss, but source Toughness 5 differs from catalogue Toughness 6; their equipment profiles also remain unresolved.
- Boss Dresseur routes to Beastboss, but source Toughness 5 differs from catalogue Toughness 6.
- Nob Portétendar routes to Bannernob, but source Objective Control 6 differs from catalogue Objective Control 3.
- Three Boyz cards each contain 19 ordinary Boyz and one Boss Nob. The pinned catalogue caps the Boy model at 18, while the source Boss Nob has two wounds and the catalogue Nob selected by the current parent has three.
- Kamion routes to Trukk, but Gros fling' and Roues kloutées do not match the candidate Dual Big Shoota and Spiked Ram profiles.
- Kass'Tanks routes to Tankbustas. The five ordinary models match Tankbusta, but the sixth named Boss Nob has two wounds versus the catalogue Tankbustas Nob's three. The catalogue requires exactly six models, with five Tankbustas and one Nob. Lance-rokettes, melee weapon, Pistolet à rokettes and Smash Hammer profiles also differ from the corresponding catalogue options; the similarly named `Rokkit Pistol, Smash Hammer` parent is not enough to resolve them.
- Méganobz remains blocked. Fling' kustom matches the Kustom Shoota Aimed numeric profile but omits its Lethal Hits keyword and the catalogue has a second Point Blank mode absent from ALN. Diskeuz' is A2 / WS4+ / S12 / AP-3 / D2, while catalogue Killsaw is A3 / WS4+ / S10 / AP-2 / D3.
- Boyz sur Squigliers maps to Squighog Boyz, but both source model profiles are Toughness 7 versus catalogue Toughness 6.
- Kopters d'la Mort maps to Deffkoptas, but Rokettes de kopter and Lames kitourn' conflict with catalogue profiles and Kalibr' has two candidate parent paths.

The six source lists are documented independently; Gabou51 is the only one with **0/19** ready at this stage. No aliases are introduced solely to make a unit name route, and no model, weapon bearer or parent bundle is inferred.

CI for PR #30: converter workflow #52885413026 **531 passed, 0 failed, 0 skipped** and independent catalogue audit #52885413203 succeeded. PR #30 squash merge: `03604cd48e8817470d107f2a91f1b429fea98092`. CI for PR #31 on final head `18c771e23a9c460aba266865f0205a3f967c52aa`: converter workflow #52887130178 **534 passed, 0 failed, 0 skipped**; independent catalogue audit #52887130181 succeeded. PR #31 squash merge: `693a990fb1cfa12e8421b232fde8d7fa0e0d4c14`.

## ROSZ export boundary

The Vulkan48 list is rejected as a complete 15-selection roster while the Big Mek with Shokk Attack Gun and Mek remain blocked. A diagnostic subset of the **13 ready selections** serializes successfully into a ROSZ archive.

The Cocotier62 list is rejected as a complete 21-selection roster while 20 selections remain blocked. Its diagnostic subset serializes the single verified **Zodgrod Wortsnagga** selection. Both tests reopen the generated archive, verify the embedded ROS document and shared game-system metadata, check the Orks root catalogue ID/revision, and compare the exported selections with the ready resolver reports. Neither partial archive is represented as the user's complete army.

The Killmut list is also rejected as a complete 18-selection roster. Its thirteen verified selections are serialized as a diagnostic partial ROSZ, and the integration test reopens the archive, checks the exported selection names against the thirteen ready resolver reports, and confirms that no ALN point-cost node is written. The full Killmut army is not represented as complete.

The Bilhobhit fourth roster is also rejected as a complete 15-selection roster while its two 11-model Boyz cards and one Deffkopta card remain blocked. The permanent integration test reopens a diagnostic partial ROSZ containing only the twelve ready selections, checks its pinned catalogue metadata, and confirms that no ALN point-cost node or point total is written.

The Gabou51 sixth roster is rejected as a complete 19-selection roster because all nineteen selections remain blocked against the pinned catalogue. No partial diagnostic ROSZ is emitted for Gabou51 because there are no verified ready selections to serialize.

The current regression files contain no temporary diagnostic output. The third Killmut parser and resolver integration covers the exact Beast Snagga multi-profile mapping, the nine-model Slugga assignment, both Wartrakk cards, the Dakkarig/Bannernob/Beastboss composite mappings, the blocked Painboss profile mismatch and the point-free thirteen-selection partial ROSZ export. A dedicated Boyz regression verifies the 19 Boy + 1 Nob split, the catalogue's maximum of 18 Boy models, and the unresolved or ambiguous source equipment. The integration test also asserts the exact five-card blocked set above. The latest verified full converter suite for the six-roster Orks coverage update is workflow [#52887130178](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52887130178), which passed **534 tests, 0 failed and 0 skipped** on the Gabou51 permanent resolver audit commit `18c771e23a9c460aba266865f0205a3f967c52aa`; independent faction catalogue audit [#52887130181](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52887130181) succeeded. The current suite covers both Orks partial ROSZ archives, all-or-nothing rejection of the full 15-selection and 21-selection rosters, the unit-scoped Toolz and Deff Dread aliases, the two distinct Big Shoota allocations, Deff Dread and Deffkopta profile conflicts, the shared-Slugga parent ambiguity, explicit model-profile diagnostics for Mozrog, Squighog Boyz, Killa Kans, Warbosses, Boyz and Gretchins, plus the Killmut third-list parser, exact multi-profile weapon aliases, explicit Beast Snagga Slugga model assignment, the full five-card blocked set and point-free partial ROSZ regression.

Orks remains **In progress**. These eight resolver-tested source lists do not cover the full faction's unit/equipment space. Five Killmut cards remain intentionally blocked by model/profile, allocation or catalogue exclusivity constraints; Bilhobbit retains two incompatible 11-model Nob loadouts and one Deffkopta Rokkit/parent mismatch; Kaos retains five blockers across Big Mek, Kommandos, Meganobz and two Deffkopta cards; Gabou51 currently has 0/19 ready because its source profiles, model limits and top-level unit routes do not match the pinned catalogue. PR #28 makes the six Kommandos weapon aliases profile-checked and routes them to the Kommando model group, but the complete card remains blocked by catalogue group constraints and unresolved cross-group equipment allocation. No production Render deployment, merge to `main`, YellowScribe import or Tabletop Simulator acceptance was performed.


## Seventh public roster: AVOIR (2,000 points)

The seventh source snapshot, [Orks : 2000 V11 ork](https://40k.armylistnetwork.com/liste-2022892-2000_v11_ork.html), is archived as `tests/fixtures/aln-orks-avoir-2022892-v11.html`. The page identifies AVOIR as author and displays a 27 July modification date. Its footer records **2,000 points / 94 models / 13 ALN units**; the parser preserves **18 separately rendered card records / 94 models**, including the attached leader and support rows. Source URL, author and CC BY-NC-SA 3.0 notice are recorded in `tests/fixtures/ALN-SOURCES.md`.

The resolver result is **0/18 ready**. The four unresolved top-level names are `Chariot d'guerre`, `Kariol' Kitu`, `Médiko` and `Pillards`. The `Pillards` → `Lootas` alias intentionally does not fall back to `Kommandos`: no `Lootas` entry exists in the pinned Orks catalogue, so the exact alias route is rejected. This also adds a shared safeguard: when an explicitly configured unit alias has no exact catalogue target, profile-based fallback cannot silently substitute a different unit.

Other cards remain blocked by proven model-profile conflicts (including the three Boss Nob rows, Ghazghkull, Boss Dresseur and Gretchins), Mek and Shokk weapon-profile mismatches, Kamion equipment conflicts, the Deff Dread's pincer/feet limitations, and Deffkopta profile and parent-bundle ambiguity. `Boyz Alpagueurs` now reaches the `Beast Snagga Boyz` catalogue root but remains blocked pending full loadout validation. The permanent detail is in [docs/orks-avoir-seventh-catalogue-audit.md](orks-avoir-seventh-catalogue-audit.md).

Converter workflow [#52947043825](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52947043825) passed **539/539 tests, 0 failures and 0 skipped**, and the independent faction catalogue audit [#52947043838](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52947043838) succeeded on commit [`6188b8d`](https://github.com/sanpoku/aln-yellowscribe-converter/commit/6188b8d2825357deec9214984c6e479f343c4b7a). Since no cards are ready, no AVOIR partial ROSZ or complete roster archive is generated. This PR is not merged and manual YellowScribe/TTS acceptance remains deferred.



### Eighth Orks source: Zinzi resolver audit

The eighth public source list, [Les Orks en V11 by Zinzi](https://40k.armylistnetwork.com/liste-2095216-les_orks_en_v11.html), is archived as `tests/fixtures/aln-orks-zinzi-2095216-v11.html`. The source footer records **2,000 points / 54 models / 14 ALN unit rows**. The parser preserves **17 separate card records / 54 models**, including attached leaders and support characters.

Against the pinned Orks catalogue revision 10602, the resolver reports **13/17 ready and 4/17 blocked**. Ready cards include Ghazghkull Thraka, Boss Dresseur sur Squigosaure, Mekadakka de gros mek, Boyz Alpagueurs, Chokboyz, Méganobz, Boss de Guerre, Groboss, Motards de guerre, Trike Morkitu, Kopters d'la Mort, Motoch'nill' and Kanonnière.

The four blocked cards are:
- **Mek:** ALN Outils de Gros Mek is S4 while catalogue Mek's Toolz is S5.
- **Kommandos:** the source Lance-rokettes is not available as a selectable option for this complete unit/model-group loadout.
- **Nobz:** Kombi-rokette does not have a proven selectable option in the source composite, while Krazeuze Kustom has three possible catalogue parents.
- **Dred eud' la Mort:** the Pince de dread profile matches Dread Klaws, but two source selections exceed the catalogue Wargear 3 maximum of one.

The Boss Dresseur's two Kikoup’ à Bestiass modes match the Beastchoppa Standard and Hunter profiles; the Boss de Guerre's Kombi-karbo modes match Kombi-skorcha; and the three-model Méganobz card has exact Kustom Shoota Aimed/Point Blank plus Power Klaw profiles. The source/catalogue evidence and permanent assertions are in [docs/orks-zinzi-eighth-catalogue-audit.md](orks-zinzi-eighth-catalogue-audit.md).

The integration test rejects a full 17-card export and builds a diagnostic partial ROSZ with only the 13 verified selections. It reopens the archive and confirms the Orks catalogue metadata and absence of all point-cost nodes. This is not a complete roster export, and manual YellowScribe/TTS acceptance remains deferred.


PR [#34](https://github.com/sanpoku/aln-yellowscribe-converter/pull/34), stacked on PR #32, validates the eighth Zinzi source with **544/544 converter tests** ([workflow #52949849607](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52949849607)) and a successful independent faction catalogue audit ([#52949849650](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52949849650)) on code/test commit `6e0b6ed87aecf84764e454206ee292a7c0990ab8`. PR #34 remains an open draft and is not merged.



### Ninth Orks source: Tof72 resolver audit

The ninth public source list, [Orks : Liste orks v11 by Tof72](https://40k.armylistnetwork.com/liste-2076480-liste_orks_v11.html), is archived as `tests/fixtures/aln-orks-tof72-2076480-v11.html`. The heading advertises 2,000 points, but the actual source footer is **1,930 points / 95 models / 15 unit rows**. The parser preserves 15 separate card records and all 95 models.

Against pinned Orks catalogue revision 10602, the resolver reports **12/15 ready and 3/15 blocked**. Ready cards are Ghazghkull Thraka, Nazdreg, Boss de Guerre, Groboss, Boyz, all five separate Gretchin cards, Méganobz and Boit'kitu (three Killa Kans).

The Boit'kitu alias is profile-verified rather than name-only: its three Klateur de Boît’ firing modes match the Kan Blasta Kill Shot, Point Blank and Dakka profiles, and Pince de Boit' matches Kan klaw. All three Killa Kans resolve with the complete two-option loadout.

**Boyz uses a composition-guarded assignment.** The Tof72 card contains 9 Boyz + 1 Boss Nob, an aggregate Fling' row of exactly 9, and one complete named Boss Nob equipment block containing Kombi-karbo + Kikoup' kustom. The assignment routes those nine Fling' to Boy models only when all four source conditions match exactly: 10 total unit models, nine Fling', a 9+1 Boy/Boss Nob split, and that exact named Boss Nob equipment block. The ordinary equipment alias Fling' → Shoota still undergoes the exact catalogue profile and option checks. A temporary global assignment was reverted because it broke Killmut's separate Boyz ambiguity regression; Killmut's 19 Boy + 1 Nob / 17 Fling' card does not match the Tof72 guards and remains blocked. The permanent integration suite checks both sides of this behavior.

**Three remaining blocked cards:**
- **Two Deff Dreads:** Karbonizeur differs from the catalogue Skorcha by AP; Gros fling' has two Big Shoota parent paths; and two Pinces de dread exceed the Deff Dread Wargear 3 maximum of one. The Dread Klaws weapon profile itself matches.
- **Morkanaute:** the unit now routes to the exact Morkanaut catalogue root. Double Gros Fling’, Méga-klateur kustom, Mega-zapeur kustom and Pince de Mork match Dual Big Shoota, Kustom mega-blasta, Kustom mega-zappa and Klaw of Mork. The grouped Lance-rokettes row remains blocked because source Kiklat' is Strength 4 while catalogue Blasta is Strength 5; Kikass/Busta matches exactly, but the grouped option cannot be forced through the mismatched mode.

The Tof72 integration test rejects the complete 15-card roster and serializes only the **12 verified selections** into a diagnostic partial ROSZ. It reopens the archive and confirms the pinned Orks catalogue ID/revision and absence of any point-cost nodes. This is not a full-army export, and manual YellowScribe/TTS acceptance remains deferred. Detailed evidence is in [docs/orks-tof72-ninth-catalogue-audit.md](orks-tof72-ninth-catalogue-audit.md).

PR [#36](https://github.com/sanpoku/aln-yellowscribe-converter/pull/36), stacked after PR #34, adds permanent parser/resolver/partial-ROSZ integration coverage and the ninth public source. Converter workflow [#52961712721](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52961712721) passed **549/549 tests, 0 failed, 0 skipped**, and independent catalogue audit [#52961712716](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52961712716) succeeded on code/test commit `cbe4dfaebff8de60b4c71163ff7e915f5a91f0cb`. The test also varies each of the four Boyz Fling' guards separately and verifies that every near-match remains ambiguous. PR #36 remains an open draft and is not merged.



### Tenth Orks source: Aldakir resolver audit

The tenth public source list, [Orks by Aldakir](https://40k.armylistnetwork.com/liste-1881676-ork.html), is archived as `tests/fixtures/aln-orks-aldakir-1881676-v11.html`. The page heading advertises 2,000 points, but the actual source footer is **1,840 points / 103 models / 18 unit rows**. The parser preserves 18 cards and all 103 models.

Against pinned Orks catalogue revision 10602, the resolver reports **0/18 ready**. The source is not a parser failure; the exact card names, model blocks and equipment rows are retained. The main findings are:
- **Character profile conflicts:** Boss de Guerre is T5 versus Warboss T6; Boss de Guerre en Méga-armure is T6 versus Warboss in Mega Armour T7; Boss Dresseur sur Squigosaure is T8/W8 versus Beastboss on Squigosaur T9/W10. These explicit routes reveal the candidate but preserve the statline mismatch.
- **Boyz and Kommandos:** Boss Nob source W2 differs from catalogue Nob W3 across the relevant cards. Additional ALN weapon rows either have no selectable catalogue option or differ from the candidate profiles. Chokboyz routes to Stormboyz but remains blocked by the Boss Nob wound conflict and Kikoup'/Choppas profile mismatch.
- **Blitza-Bomba:** the source routes to Blitza-bommer. Coque blindée matches Armoured Impact, and Gros fling' matches Big shoota. Super fling' jumelé remains blocked because ALN gives A4, while the catalogue Dual Supa-shoota has A8.
- **Legacy unit datasheets absent from the pinned catalogue:** Kram'Boyz → Burna Boyz, Pillards → Lootas, Boosta-Klasta Kustom → Kustom Boosta-blasta, Brikojets Mégach'nillés → Megatrakk Scrapjet, and Dragsta Shokk → Shokkjump Dragsta. All five targets are absent from this pinned Orks catalogue. The strict explicit-alias rule therefore refuses fallback to Kommandos or another superficially similar unit.
- **Other blockers:** Gros Mek with Shokk Attack Gun's Kanon Shokk profile conflicts with the named catalogue option and Grot Assistant is not selectable; Kamion's Gros fling'/Roues kloutées/Boule kikass' do not form an exact Trukk loadout; Boyz Alpagueurs has an unmatched Nob Alpagueur model and weapon rows; Boyz sur Squigliers has source T7 models against catalogue T6.

No selections are ready, so the complete roster is rejected and no partial diagnostic ROSZ is emitted. The source footer's 1,840 points is metadata only. Detailed source, profile and unit-route evidence is in [docs/orks-aldakir-tenth-catalogue-audit.md](orks-aldakir-tenth-catalogue-audit.md).

PR [#37](https://github.com/sanpoku/aln-yellowscribe-converter/pull/37), stacked after PR #36, adds the tenth source fixture and permanent parser/resolver integration tests. On the current PR head `73ddab61180688fabecf8bd4f7b3038c4c42d500`, converter workflow [#52964880440](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52964880440) passed **553/553 tests, 0 failed, 0 skipped**, and independent catalogue audit [#52964880436](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52964880436) succeeded. The latest code/test change is `caa682e55d62e182113fb18ff67413fddb371ad5`; subsequent commits synchronize docs and PR metadata. PR #37 remains an open draft and is not merged.



 
### Eleventh Orks source: Petouman resolver audit

The eleventh public source list, [Orks : Warhorde 2026 by Petouman](https://40k.armylistnetwork.com/liste-1956455-warhorde_2026.html), is archived as `tests/fixtures/aln-orks-petouman-1956455-warhorde-2026.html`. The actual ALN footer is **1,995 points / 109 models / 17 units**. The parser preserves 17 separate card records and all 109 models, including three distinct Boyz cards, two Kamions and two Nobz cards.

Against pinned Orks catalogue revision 10602, the resolver reports **0/17 ready**. All 17 cards now match an explicit catalogue unit route, so the result is not a unit-name parsing failure; the remaining blockers are source/catalogue model profiles, equipment ownership, selectable options and exact weapon profiles. No partial ROSZ is generated.

The eleventh source adds three useful explicit roots that were not previously mapped at unit level:
- **Frimeurs → Flash Gitz.** The unit/model candidate is identified as Flash Gitz / Flash Git, but the ALN model has W2 versus the pinned catalogue Flash Git W3, and the complete source loadout is not a selectable match.
- **Gretchins → Gretchin.** The exact unit route exposes a source Gretchin profile T2 / Sv7+ / OC2 versus catalogue T2 / Sv6+ / OC1. The source also contains ten Gretchins plus a named Fouettard. A standalone Runtherd profile exists in the catalogue, but it is not a selectable child of the Gretchin unit's Models group; the converter deliberately does not alias Fouettard to a non-selectable entry.
- **Nobz → Nob.** The exact unit/model route exposes source Nob W2 versus catalogue Nob W3. The two ten-model Nobz cards each remain blocked, with their Kalibr' and Pince énergetik' rows not proven as selectable model equipment.

Other source-backed blockers:
- **Ghazghkull and Makari:** source Ghazghkull T6/W10 versus catalogue T10/W16; Makari has no unique selectable model match and the Makari-specific loadout cannot be attached safely.
- **Warbosses:** both Boss de Guerre cards route to Warboss but source T5 differs from catalogue T6. Boss de Guerre en Méga-armure routes to Warboss in Mega Armour but source T6 differs from catalogue T7. Their weapon and enhancement rows remain unresolved.
- **Gros Mek:** routes to Big Mek. Méga-klateur kustom conflicts with the named Kustom mega-blasta option; Foreuz' is not selectable on the matched model, and the enhancement is unresolved.
- **Three Boyz cards:** the source preserves one 19 Boy + 1 Boss Nob card and two 9 Boy + 1 Boss Nob cards. Each Boss Nob is W2 versus catalogue W3. On the 20-model card, the aggregate Kalibr' (20) and Kikoup' (20) quantities cannot be safely distributed over 19 Boy models and one Nob; the resolver does not round, divide or reassign equipment.
- **Two Kamions:** both route to Trukk but retain the same three equipment conflicts: Gros fling' does not match Dual Big Shoota, Roues kloutées does not match Spiked Ram, and Boule kikass' has no selectable option.
- **Méganobz:** Fling' kustom has no matching selectable option; Diskeuz' conflicts with catalogue Killsaw (source A2 / WS4+ / S12 / AP-3 / D2 versus catalogue A3 / WS4+ / S10 / AP-2 / D3).
- **Kommandos and Chokboyz:** each Boss Nob has W2 versus catalogue W3. Kommandos also retain a two-parent ambiguity for Kalibr', Kikoup' and Bélié profile conflicts, and unsupported Grot-leurr' / Squig-bombe rows; Chokboyz Kikoup' conflicts with Choppas.

The permanent tests in `tests/orks-petouman-eleventh-parser.integration.test.js` and `tests/orks-petouman-eleventh-resolver.integration.test.js` preserve every card and named model block, verify the exact unit routes and the source/catalogue conflicts, and reject complete export. The source footer's 1,995 points remains metadata only. Because **zero selections are ready**, the test explicitly verifies that no partial ROSZ archive is emitted.

Full source and catalogue evidence is in [docs/orks-petouman-eleventh-catalogue-audit.md](orks-petouman-eleventh-catalogue-audit.md).

PR [#38](https://github.com/sanpoku/aln-yellowscribe-converter/pull/38), stacked after PR #37, adds the eleventh public Orks source and permanent parser/resolver coverage. Converter workflow [#52967988885](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52967988885) passed **556/556 tests, 0 failed, 0 skipped**, and independent catalogue audit [#52967988878](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52967988878) succeeded on code/test commit `c0c8e45bbcd38fd5caeb1cb09ffcc6101a36d225`. PR #38 remains an open draft and is not merged.



 
### Twelfth Orks source: Fina27 Goffs resolver audit

The twelfth public source list, [Orks "Goffs" by Fina27](https://40k.armylistnetwork.com/liste-2125649-orks_quot_goffsquot.html), is archived as `tests/fixtures/aln-orks-fina27-2125649-goffs-v11.html`. The heading advertises **2,000 points**, while the actual footer is **1,985 points / 75 models / 13 unit rows**. The parser expands the three `[2X]` markers into **16 distinct card records / 75 models**: two Mekadakka de gros mek, two Meneur: Boss de Guerre and two Buggys de guerre cards. The copy marker after the attached-leader prefix is now explicitly tested; each Boss de Guerre remains a separate card with its Meneur role.

Against pinned Orks catalogue revision 10602, the resolver reports **7/16 ready and 9/16 blocked**. Ready cards are Nazdreg, both Mekadakka de gros mek, both Boss de Guerre, Médiko and Boit'kitu (three Killa Kans).

**The two Boss de Guerre cards gained exact profile-verified routing.** Unit-scoped `Kombi-rokette → Kombi-rokkit` mapping compares both ALN profiles to the pinned catalogue: Rokette Kikass matches Busta Rokkit at 24" / A1 / BS5+ / S10 / AP-2 / D3; Fling' matches Shoota at 18" / A2 / BS5+ / S4 / AP0 / D1 with Rapid Fire 1 and Lethal Hits. The `reportEquipmentProfileMismatches` safeguard remains enabled, and a negative integration variant changes the source Fling' strength from 4 to 5 to prove that a near-match stays blocked. The alias is scoped only to Boss de Guerre.

**Nine cards remain blocked:**
- **Three Boyz cards:** two 20-model cards and one 10-model card. The 20-model equipment rows contain unmatched Kalibr' (18), Krameur and Kikoup' (18) quantities and unassigned Boss Nob Fling' kustom; Pince énergetik' remains ambiguous between three catalogue parent choices. The ten-model card has its own Kalibr' / Boss Nob loadout blockers and the same three-parent Pince ambiguity.
- **Kamion:** Lance-rokettes, Bélié pointu and Pince katrap' have no matching selectable Trukk options in this source loadout.
- **Kass'Tanks (6):** the separate Boss Nob block retains Pistolet à rokettes and Kikoup' without matching selectable model options; Rokette Pulsor has no matching model equipment option.
- **Kopters d'la Mort (6):** Lance-rokettes has no matching selectable option; Kustom mega-blasta has two candidate parents and an explicit child quantity conflict with a required sibling in the selected composite parent.
- **Two Buggys de guerre:** both cards remain blocked on Spécial du mek and Kanon à Rivets, which have no matching selectable Warbuggy options.
- **Dred eud' la Mort:** Lance-rokettes and Méga-klateur kustom each have two possible catalogue parents; the source does not prove which parent bundle is intended.

The parser regression preserves the source's 1,985-point footer as metadata and keeps all 16 expanded cards distinct. The complete 16-card roster is rejected; the integration test generates a partial ROSZ from only the **seven verified cards**, reopens it, confirms pinned catalogue ID/revision 10602, and verifies that no point-cost data is serialized. Manual YellowScribe/TTS acceptance remains deferred. Full source and catalogue evidence is in [docs/orks-fina27-twelfth-catalogue-audit.md](orks-fina27-twelfth-catalogue-audit.md).

PR [#39](https://github.com/sanpoku/aln-yellowscribe-converter/pull/39), stacked after PR #38, adds the twelfth public Orks source, permanent parser/resolver coverage and the profile-checked Boss de Guerre Kombi-rokkit mapping. Converter workflow [#52977074527](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52977074527) passed **561/561 tests, 0 failed, 0 skipped**, and independent catalogue audit [#52977074523](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52977074523) succeeded on code/test commit `b45f6cd7bbc4e0b82e1337ec51354f62af257470`. PR #39 remains an open draft and is not merged.



 
### Thirteenth Orks source: BobShink resolver audit

The thirteenth public source list, [Orks : 2000 POINTS by BobShink](https://40k.armylistnetwork.com/liste-1929690-2000_points.html), is archived as `tests/fixtures/aln-orks-bobshink-1929690-2000-points-v11.html`. The actual ALN footer is **2,000 points / 73 models / 18 units**. The parser preserves 18 card records and all 73 models, including two distinct Boyz squads, two separate Boyz Alpagueurs squads, a Gretchin/Fouettard mixed unit, a four-model Squighog unit, and two distinct Deff Dreads.

Against pinned Orks catalogue revision 10602, the resolver reports **0/18 ready**. **15/18 cards match candidate catalogue unit roots; 3/18 have no exact selectable root.** This is not a parser failure, and it does not justify substituting a similar-looking vehicle datasheet.

The missing top-level roots are:
- **Kariol' Kichass'**: no exact Kariol' Kichass' unit entry. Do not substitute a Gorkanaut, Battlewagon or another large vehicle.
- **Chariot d'guerre**: no exact Chariot d'guerre unit entry. Do not substitute a Trukk or Battlewagon.
- **Gorkanaute**: no exact Gorkanaute unit entry. Do not substitute a Morkanaut or another walker.

The fifteen routed cards retain these profile and loadout blockers:
- **Mozrog Skragbad → Mozrog Skragbad:** source T8/W8 versus catalogue T9/W10; Fuzi kikogn', Étripeur and Mâchoires de Gros Krok' have no matching selectable model options.
- **Boss Dresseur → Beastboss:** source T5 versus catalogue T6; Fling', Kikoup' de Dresseur and Pince d'Alpagueur do not resolve to selectable model equipment.
- **Gros Mek en Méga-armure → Big Mek in Mega Armour:** Méga-klateur kustom and Pince énergetik' have no matching selectable options on the candidate model.
- **Mek → Mek:** source Méga kalibr' kustom conflicts with catalogue Kustom Mega-Slugga; Klé à molett’ conflicts with Mek's Toolz.
- **Two Boyz (10) cards → Boyz:** each preserves 9 Boyz + 1 Boss Nob; the Boss Nob is W2 versus catalogue Nob W3. The separate named Boss Nob Kalibr' / Gros kikoup' block has no unique selectable owner, and Kikoup' is not a matching option.
- **Two Boyz Alpagueurs (10) cards → Beast Snagga Boyz:** each preserves 9 Boyz Alpagueurs + 1 Nob Alpagueur. The named Nob has no unique selectable catalogue model match; its named equipment owner is unresolved and Kikoup' is not a matching option.
- **Gretchins (11) → Gretchin:** source T2/Sv7+/OC2 versus catalogue T2/Sv6+/OC1. Fouettard has no unique selectable model match; Pétoire grot and Arme de corps à corps have no matching model options.
- **Méganobz (3) → Meganobz:** Fling' kustom has no matching selectable option; Pince énergetik' conflicts with catalogue Power Klaw weapon characteristics.
- **Boyz sur Squigliers (4) → Squighog Boyz:** source T7 versus catalogue T6 for both ordinary riders and Nob sur Squig Krazeur; Armes de grot de selle, Kipik', Mâchoires de Squiglier and Squig-bombe remain unresolved.
- **Boit'kitu (3) → Killa Kans:** source M6/T6 versus catalogue M8/T7; Fling' de Boit' and Pince de Boit' do not resolve to selectable model equipment.
- **Two Dred eud' la Mort cards → Deff Dread:** Pince de dread profile conflicts with Dread Klaws; Pieds kikraz’ has no matching selectable option. The cards stay separate and are not deduplicated.
- **Kopters d'la Mort (3) → Deffkoptas:** Rokettes de kopter conflicts with Rokkit launcha; Lames kitourn' conflicts with Spinnin' blades; Kalibr' has two possible parent choices and stays ambiguous.

The named-model parser blocks are important in this source: the two Boyz squads' Boss Nob equipment, the two Boyz Alpagueurs squads' Nob Alpagueur equipment, the Gretchin Fouettard block and the Squighog Nob sur Squig Krazeur block remain attached to their source-named models. The resolver does not redistribute those rows to ordinary squad members just to satisfy a candidate catalogue selection.

The permanent tests in `tests/orks-bobshink-thirteenth-parser.integration.test.js` and `tests/orks-bobshink-thirteenth-resolver.integration.test.js` preserve the 18 cards / 73 models, the mixed-model groups and named equipment, the 15/18 routed result, the three exact missing roots, all source/catalogue conflicts and the zero-ready export gate. The source footer's 2,000 points is metadata only. Because **zero selections are ready**, the complete roster is rejected and no partial ROSZ archive is emitted.

Full source and catalogue evidence is in [docs/orks-bobshink-thirteenth-catalogue-audit.md](orks-bobshink-thirteenth-catalogue-audit.md).

PR [#40](https://github.com/sanpoku/aln-yellowscribe-converter/pull/40), stacked after PR #39, adds the thirteenth public Orks source and permanent parser/resolver coverage. Converter workflow [#52978488598](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52978488598) passed **564/564 tests, 0 failed, 0 skipped**, and independent catalogue audit [#52978488549](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52978488549) succeeded on code/test commit `3bd9d5e6b531e8007bdda1a41c7dd65a73af186b`. Subsequent source documentation was synchronized on the same branch; PR #40 remains an open draft and is not merged.



 
### Fourteenth Orks source: Avactor resolver audit

The fourteenth public source list, [Orks : Test by Avactor](https://40k.armylistnetwork.com/liste-2042536-test.html), is archived as `tests/fixtures/aln-orks-avactor-2042536-test-v11.html`. The actual ALN footer is **2,000 points / 90 models / 22 units**. The parser expands the twelve visible headings into **22 distinct card records / 90 models**, including three Boyz cards, three Kamions, two Kommandos, three Motards de guerre, three Boosta-Klasta Kustom and two Mekadakka de gros mek cards.

Against pinned Orks catalogue revision 10602, the resolver reports **0/22 ready**. **19/22 cards match candidate catalogue unit roots; the three Boosta-Klasta Kustom cards cannot be selected because their Kustom Boosta-blasta candidate is not an available top-level unit entry**.

The three missing selections are all the duplicated **Boosta-Klasta Kustom** cards. The resolver does not fall back to Warbuggies or another similar vehicle when the pinned catalogue lacks a selectable Kustom Boosta-blasta root.

The nineteen cards with candidate roots retain these blockers:
- **Wazdakka Gutsmek:** the exact root is found, but Masse filante et flammes d'échappement has no matching selectable equipment option. The source Warlord marker is preserved.
- **Boss Snikrot:** Kalibr' and Crocs de Mork have no matching selectable options on the candidate model.
- **Mozrog Skragbad:** source T8/W8 versus catalogue T9/W10; Fuzi kikogn', Étripeur and Mâchoires de Gros Krok' remain unmatched.
- **Three Boyz squads:** each contains nine Boyz and a Boss Nob W2 versus catalogue Nob W3. The named Boss Nob equipment cannot be assigned uniquely; Lance-rokettes profile conflicts with Rokkit Launcha; Kikoup' has no selectable option.
- **Three Kamions:** Gros fling' conflicts with Dual Big Shoota, Roues kloutées conflicts with Spiked Ram, and Boule kikass' has no selectable option.
- **Gretchins avec Fouettard:** source Gretchin Sv7+/OC2 versus catalogue Sv6+/OC1; Fouettard has no unique model match; Pétoire and Arme de corps à corps have no selectable model equipment options.
- **Two Kommandos squads:** Boss Nob W2 versus catalogue W3, several weapon profile/option conflicts, and Kalibr' remains ambiguous between two catalogue parents.
- **Boyz sur Squigliers (8):** source T7 versus catalogue T6 for seven riders and the named Nob sur Squig Krazeur; the Nob's model-specific equipment remains unresolved.
- **Three Motards de guerre squads:** each preserves two ordinary bikers and a named Boss Nob; Dakkafling' jumelé, Arme de corps à corps and Gros kikoup' do not resolve to selectable Warbiker equipment.
- **Motoch'nill':** Fling' kustom has a profile conflict with Kustom shoota; Kikoup's has no matching selectable option.
- **Two Mekadakka de gros mek:** both route to Big Mek Dakkarig, but Canon Blitz has a profile conflict with Blitzkannon.

The source's repeated-card structure remains distinct: three Boyz, three Kamions, two Kommandos, three Motards de guerre, three Boosta-Klasta Kustom and two Mekadakka cards. Named Boss Nob and Fouettard equipment blocks are not redistributed across ordinary models.

The permanent tests in `tests/orks-avactor-fourteenth-parser.integration.test.js` and `tests/orks-avactor-fourteenth-resolver.integration.test.js` lock the 22 cards / 90 models, every repeated-copy expansion, Wazdakka's Warlord marker, mixed-model equipment blocks, 19/22 candidate roots, the three exact Boosta-Klasta missing roots and the zero-ready export gate. The source footer's 2,000 points is metadata only. Because **zero selections are ready**, the complete roster is rejected and no partial ROSZ archive is emitted.

Full source and catalogue evidence is in [docs/orks-avactor-fourteenth-catalogue-audit.md](orks-avactor-fourteenth-catalogue-audit.md).

PR [#41](https://github.com/sanpoku/aln-yellowscribe-converter/pull/41), stacked after PR #40, adds the fourteenth public Orks source and permanent parser/resolver coverage. Converter workflow [#52980129252](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52980129252) passed **567/567 tests, 0 failed, 0 skipped**, and independent catalogue audit [#52980129208](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/52980129208) succeeded on code/test commit `2080d457ff74d7b4b7fcf487041f33e8f531e30e`. PR #41 remains an open draft and is not merged.

### Fifteenth Orks source: Perceval34Ch218 catalogue audit

The fifteenth public pure Orks source, [Orks : VROOOM VROOOM MOTHEFUCKA by Perceval34Ch218](https://40k.armylistnetwork.com/liste-2119938-vrooom_vrooom_mothefucka.html), is archived as tests/fixtures/aln-orks-perceval34ch218-2119938-vrooom-vrooom-mothefucka-v11.html. The actual ALN footer is **1,990 points / 61 models / 11 units**, while the parser preserves **17 separate card records / 61 models**. The title's 2,000-point label is not substituted for the footer. The two separate three-model Kopters d'la Mort cards and the named Boss Nob, Nob Alpagueur, Kass'Tanks Boss Nob and Nob sur Squig Krazeur equipment blocks remain distinct.

Against pinned Orks catalogue revision 10602, the roster remains **not ready for complete export**. A list-fingerprint-conditional mapping resolves **Chariot d'guerre → Battlewagon**: the exact Unit profile (including InvSv 6++ / InSv 6+ parity) and all four Battlewagon-specific equipment choices match, with two Big shootas and three melee options. This is intentionally not a global Chariot alias and applies only to the exact title / 17 parsed selections / 61 model fingerprint.

The second vehicle candidate, **Kariol' Kichass' → Kill Rig**, is also list-scoped and remains blocked because source InvSv **6++** conflicts with the pinned Kill Rig's empty InSv characteristic. Four weapon rows have exact catalogue-profile candidates (Lobeur Lourd/Eavy Lobba, Boyz bouchers/Butcha Boyz, Cornes et sabots sauvages/Savage Horns and Hooves, and Lames de scie/Saw Blades). Kanon kipik' remains under its explicit equipment-profile block for a conditional effect not represented by the pinned catalogue. These weapon matches do not override the independent Unit-profile conflict.

The resolver integration test rejects a complete export and builds only a diagnostic partial ROSZ from approved selections, including the verified Battlewagon. The archive test confirms the pinned Orks catalogue ID/revision and excludes all point-cost/roster-total fields. ALN's 1,990-point footer remains metadata only. Full evidence and CI references: [docs/orks-perceval34ch218-fifteenth-catalogue-audit.md](orks-perceval34ch218-fifteenth-catalogue-audit.md). On code/test commit 6b3135c9a43852944006790c770b67d9e21fdae4, converter workflow [#53048412056](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53048412056) passed **575/575 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53048412046](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53048412046) succeeded. PR #42 remains an open draft stacked after PR #41.


### Sixteenth Orks source: Cetac catalogue audit

The sixteenth pure public Orks source, [Orks : ORKS 2000 by Cetac](https://40k.armylistnetwork.com/liste-2112171-orks_2000.html), is archived as `tests/fixtures/aln-orks-cetac-2112171-orks-2000-v11.html`. The ALN heading advertises 2,000 points, while the actual footer records **1,925 points / 77 models / 15 units**. The semantic snapshot preserves **13 displayed rows / 77 models**; the two `[2X]` markers expand Kamion and Boit'kitu into **15 separate selections**.

Against pinned Orks catalogue revision 10602, the resolver now reports **10/15 ready** and **5/15 blocked**. The ready set contains Boss de Guerre, Trike Morkitu, the 10-model Boyz card, both Kamion/Trukk selections, Frimeurs, Kass'Tanks, Motards de guerre and both Boit'kitu cards. The two Boit'kitu cards remain separate three-model Killa Kans selections, each with its three Kan Blasta and three Kan klaw entries preserved. The blocked set contains Gros Mek (unmatched Méga-klateur kustom), the 20-model Boyz card (unmatched/ambiguous Nob and aggregate Fling' allocation), Nobz (catalogue group constraints), Kopters d'la Mort (unmatched Rokkit and ambiguous composite parents) and Dred eud' la Mort (Karbonizeur/Skorcha profile conflict).

The complete 15-selection roster is rejected by the export gate. The diagnostic partial ROSZ contains **exactly the 10 ready selections**, reopens against the pinned Orks catalogue root/revision and is checked for absence of all point-cost and roster-total fields. ALN's 1,925 points remain source metadata only. Full evidence is in [docs/orks-cetac-sixteenth-catalogue-audit.md](orks-cetac-sixteenth-catalogue-audit.md). On code/test commit `cc14771f8f3a6dc675f89b384f5d811ec6ac6ae9`, converter workflow [#53135781913](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53135781913) originally passed **577/577 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53135781829](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53135781829) succeeded. The latest PR #45 validation advances Cetac to **10/15 ready**, with a ten-selection partial ROSZ verified by converter workflow [#53170794457](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53170794457) (582/582 tests) and catalogue audit [#53170794460](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53170794460). PR #43 remains a draft stacked after PR #42.

### Seventeenth Orks source: Angmar catalogue audit

The seventeenth pure public Orks source, [Orks : 21 novembre 2026 by Angmar](https://40k.armylistnetwork.com/liste-2109438-21_novembre_2026.html), is archived as `tests/fixtures/aln-orks-angmar-2109438-21-novembre-2026-v11.html`. Its footer records **2,000 points / 26 models / 14 ALN units**, and the parser preserves all **14 independent card rows**.

Against pinned Orks catalogue revision 10602, the resolver reports **11/14 ready** and **3/14 blocked**. Ready: Ghazghkull Thraka, both Boss Dresseur cards (Beastboss), all six individual Motards de guerre cards (Warbikers) and both Blitza-Bomba cards (Blitza-bommer). Blocked: both explicitly tagged `[Legends] Boss de Guerre sur Békane` cards have no unique selectable top-level catalogue entry and are not redirected to a standard unit; Krabouilleur is identified as a Stompa candidate only under the exact list-title / 14-selection / 26-model fingerprint, but ALN InvSv **5++** conflicts with the pinned Stompa InSv **6+**. Its five listed equipment rows also remain unmatched, so the Stompa candidate is not ready.

The conditional Krabouilleur route and model alias are scoped to that exact roster fingerprint, and invulnerable-save parity remains a mandatory guard. No generic Krabouilleur → Stompa mapping or unsupported Stompa weapon aliases are introduced. The complete 14-selection export is rejected; a point-free diagnostic partial ROSZ contains exactly the **11 ready cards**, and is reopened against the pinned Orks root/revision. Full evidence is in [docs/orks-angmar-seventeenth-catalogue-audit.md](orks-angmar-seventeenth-catalogue-audit.md). On code/test commit `c083f3cf2e820753ca510718a50930fcc663026d`, converter workflow [#53136684435](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53136684435) passed **579/579 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53136684438](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53136684438) succeeded. PR #44 remains an open draft stacked after PR #43.

Orks now has **twenty-seven pure public source fixtures with parser/resolver coverage**. This remains source-sample coverage, not full-faction completion. Dracos121 continues to be tracked separately as a mixed Orks / Chaos Knights diagnostic.


### Eighteenth Orks source: Cylindrique le germain catalogue audit

The eighteenth pure public Orks source, [Orks : Ork v11 by Cylindrique le germain](https://40k.armylistnetwork.com/liste-2079581-ork_v11.html), is archived as `tests/fixtures/aln-orks-cylindrique-2079581-ork-v11.html`. The page heading advertises 2,000 points, while the actual ALN footer records **1,995 points / 84 models / 18 units**. The parser preserves all **18 displayed rows / 84 models**, including three separate Boyz cards, two Kamions and all named Boss Nob equipment groups.

Against pinned Orks catalogue revision 10602, the resolver now reports **15/18 ready** and **3/18 blocked**. Ready: Nazdreg, Bizarboy → Weirdboy, Groboss → Bigboss, Médiko → Painboy, all three Boyz cards → Boyz, both Kamion cards → Trukk, Frimeurs → Flash Gitz, Gretchins → Gretchin, Méganobz → Meganobz, Motards de guerre → Warbikers, Motoch'nill' → Wartrakks and Kanonnière → Gunwagon. Groboss' `[Marée Verte] M’as-tu-vu Féroce` enhancement remains an explicit unmatched-enhancement note/warning but does not block the exact core unit loadout.

**Boyz profile evidence and composition guard.** `Kombi-rokette` now maps to `Kombi-rokkit` under the Boyz unit scope, with both firing modes explicitly mapped to their ALN source profiles. Their characteristics match the pinned catalogue exactly: Busta Rokkit 24" / A1 / BS5+ / S10 / AP-2 / D3; Shoota 18" / A2 / BS5+ / S4 / AP0 / D1, Rapid Fire 1 and Lethal Hits. The named Boss Nob's `Kikoup' kustom` maps to `Kustom Choppa`; intersecting those two options uniquely selects the composite parent `Kombi-rokkit, Kustom Choppa`.

The three ten-model Boyz cards each preserve **9 Boy + 1 Boss Nob**. A second conditional assignment sends the aggregate `Fling'` count of **8** to ordinary Boy models only when the exact 10-model / 9+1 split and the named Nob's `Kombi-rokette` + `Kikoup' kustom` inventory match. This second rule is separate from the pre-existing nine-Fling' Bilhobbit configuration. It does not create a static or faction-wide Shoota bearer rule. All three Boyz cards now resolve ready with eight Shootas assigned to ordinary Boy models and the Boss Nob's two-item Kombi-rokkit/Kustom Choppa parent preserved.

The **three blocked selections** are:
- Gros Mek: `Tracto-klateur` has no matching selectable catalogue option.
- Kass'Tanks: the two Wargear 2 choices cannot be safely assigned to its one Boss Nob; the catalogue group's maximum of one option is exceeded.
- Nobz: the exact `Kombi-rokette` profiles map to `Kombi-rokkit`, `Krazeuze Kustom` matches `Kustom Krumpa`, and `Gros Fling’ Kustom` matches `Kustom Big Shoota`. The `Krazeuze Kustom` option nevertheless remains ambiguous among three catalogue parents because no per-model Nob split or named carrier is present in the ALN card; eight Kustom Big Shoota selections also exceed the pinned catalogue group's maximum of two.

**Nobz diagnostic refinement.** These three Nobz aliases are configured only for the exact Cylindrique fingerprint (`Orks : Ork v11 [2000 points]`, 18 selections / 84 models), so the unrelated Zinzi Nobz source keeps its prior behavior. The two Kombi-rokkit firing modes are profile-verified against Busta Rokkit and Shoota, the melee profile of Krazeuze Kustom matches Kustom Krumpa, and the Gros Fling’ Kustom profile matches Kustom Big Shoota. Exact profile aliases do not settle the Nob parent choice: three composite bundles still contain Kustom Krumpa, and the source card does not provide a named Nob loadout or per-model split to establish which parent bundle is selected. Separately, eight Kustom Big Shoota selections violate the catalogue group's maximum of two. This card therefore remains blocked; aliases clarify candidates, not readiness.

The complete 18-selection export is rejected. The diagnostic partial ROSZ contains **exactly the 15 resolver-approved selections**, reopens against the pinned Orks catalogue root/revision and is checked for absence of unit/roster costs and total-point fields. ALN's 1,995-point footer remains metadata only. Full evidence is in [docs/orks-cylindrique-eighteenth-catalogue-audit.md](orks-cylindrique-eighteenth-catalogue-audit.md). On code/test commit `0d1019a71a9edb274dc4e2d045b9176b315e03d3`, converter workflow [#53170794457](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53170794457) passed **582/582 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53170794460](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53170794460) succeeded. PR #45 remains an open draft stacked after PR #44.



**Cross-roster profile-alias collision fix (1 January 2027).** The faction-wide profile alias `Lance-rokettes Kikass` normalized to the same key as the raw ALN profile `Lance-rokettes - Kikass`. Before the fix, the profile builder applied that unrelated alias even when the equipment was not selected on the current card, overwriting genuine source evidence and producing false unmatched/profile-conflict blockers. `buildEquipmentProfilesByName` now skips an unrequested alias when an existing raw ALN profile already occupies that normalized key, while continuing to process explicitly selected aliases and named-model equipment. The regression proves that both Rokkit launcha firing modes remain available. This unlocks both Kamion cards in Cylindrique and Cetac, and the Kommandos card in Zinzi; Kaos remains blocked only by its genuine Wargear-group and bearer-allocation constraints. The shared PR #45 head passed 582/582 converter tests and the independent faction catalogue audit.

Orks now has **twenty-six pure public source fixtures with parser/resolver coverage**. This remains source-sample coverage, not full-faction completion. Dracos121 continues to be tracked separately as a mixed Orks / Chaos Knights diagnostic.


### Twenty-seventh Orks source: Ghorat Equipe 2026 POST TOURNOI catalogue audit

The twenty-seventh pure public Orks source, [Orks : Equipe 2026 POST TOURNOI by Ghorat](https://40k.armylistnetwork.com/liste-2109583-equipe_2026_post_tournoi.html), is archived as `tests/fixtures/aln-orks-ghorat-2109583-equipe-2026-post-tournoi.html`. The ALN page title advertises 2,000 points, while its footer records **2,005 points / 87 models / 16 units**. The parser preserves **11 physical card rows / 16 expanded selections / 87 models**: three Boyz Alpagueurs selections, two Chokboyz and three Gretchins selections remain separate after expanding the [3X]/[2X]/[3X] markers. The source's CC BY-NC-SA 3.0 notice is retained.

Against pinned Orks catalogue revision 10602, the resolver now reports **15/16 ready** and **1/16 blocked**. Ready: Ghazghkull Thraka, Mozrog Skragbad, Nazdreg, Boss de Guerre en Méga-armure, Boss Dresseur sur Squigosaure, all three Boyz Alpagueurs cards, both Chokboyz cards, all three Gretchins cards, and both Méganobz cards (five and six models). The single remaining blocker is Kariol' Kichass' → Kill Rig: the source's `Kanon kipik'` retains a conditional charge/Overwatch effect that the pinned `Stikka Kannon` profile does not represent. The resolver does not accept a merely similar Anti-MONSTER/VEHICLE profile.

**Mozrog's verified Etripeur alias.** The source equipment item `Étripeur` now maps to `Gutrippa` only within the `Mozrog Skragbad` unit settings. Its two ALN profiles are preserved separately: Standard (A6 / WS2+ / S9 / AP-2 / D2) and Chasseur (A6 / WS2+ / S12 / AP-2 / D6+1). Both match the corresponding Gutrippa catalogue profile characteristics; the source's translated Abattage/Cleave and Hunter/Touches Fatales keywords align. The alias does not create a faction-wide mapping.

The complete 16-selection roster remains rejected because Kariol' Kichass' is blocked. A diagnostic partial ROSZ contains **exactly 15 approved selections / 86 models**, reopens against the pinned Orks root/revision and is checked for absence of unit/roster point costs and total-point fields. The 2,005-point source footer remains metadata only. Full evidence: [docs/orks-ghorat-post-tournament-twenty-seventh-catalogue-audit.md](orks-ghorat-post-tournament-twenty-seventh-catalogue-audit.md). On code/test commit `2e625352b686e5e805fcfd7f9c5c03616b297980`, converter workflow [#53232008854](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53232008854) passed **600/600 tests, 0 failed**, and independent catalogue audit [#53232008841](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53232008841) succeeded. PR #54 remains an open draft stacked after PR #53; manual YellowScribe/TTS acceptance remains deferred.


### Twenty-eighth Orks source: Kalel 76110 Speed catalogue audit

The twenty-eighth pure public Orks source, [Orks : Speed by Kalel 76110](https://40k.armylistnetwork.com/liste-2114945-speed.html), is archived as `tests/fixtures/aln-orks-kalel-2114945-speed.html`. The source page shows modification date **3 December** without a year and retains its CC BY-NC-SA 3.0 notice. Its title advertises **2,000 points**, while its footer records **1,940 points / 92 models / 17 units**, with 60 points remaining. The parser preserves 14 physical card rows and expands the four [2X] groups (Fouettard, Gretchins, Kopters d'la Mort and Motoch'nill') into **18 selections / 92 models**; the separate `Meneur : Trike Morkitu` card is not discarded to force the parser result to match the footer unit count.

Against pinned Orks catalogue revision 10602, **15/18 selections / 66 models are ready**. Ready: Mozrog Skragbad, Wazdakka Gutsmek, Boss de Guerre, both Fouettards, Mekadakka de gros mek, both 20-model Gretchins cards, Boyz sur Squigliers, both six-model Motards de guerre cards, Trike Morkitu, both Motoch'nill' cards and Chariot d'guerre. The three blocked selections are one 20-model Boyz card and both three-model Kopters d'la Mort cards.

**Roster-specific Squighog mapping.** The source's four-model Squighog unit consists of three Squighog Boy models and a named Nob on Smasha Squig. Its two `Kipik'` profiles match the pinned `Stikka` ranged and melee profiles; the three aggregate `Gueule de Squig` are assigned to the three Squighog Boy models, while the Nob keeps its own separate Slugga / Big Choppa / Squig's Jaws loadout. This setting is activated only for the exact `Orks : Speed [2000 points]` fingerprint with 18 expanded selections and 92 models; the existing Timplaw fingerprint is kept independent and no generic faction-wide alias is added.

The Boyz card remains blocked: `Fling'` ×19 has ambiguous Boy/Nob bearer allocation, and the pinned catalogue maximum for ordinary Boy models is 18 while the source card requires 19. Both Kopters cards remain blocked by unmatched `Lance-rokettes` and ambiguous `Kalibr'`, `Kikoup'` and `Lames kitourn'` composite parent choices. Do not broaden Adi's source-specific Deffkopta launcher mapping to this list. The complete roster is rejected; a diagnostic point-free ROSZ contains exactly fifteen approved selections / 66 models and is checked for absent cost/points data.

On code/test commit `42c953fe9b4c02cf34f7f51e6b57b106ef57d5ca`, converter workflow [#53233213595](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53233213595) passed **602/602 tests, 0 failed**, and independent catalogue audit [#53233213617](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53233213617) succeeded. Full per-source evidence: [docs/orks-kalel-speed-twenty-eighth-catalogue-audit.md](orks-kalel-speed-twenty-eighth-catalogue-audit.md). PR #55 remains an open draft stacked after PR #54; manual YellowScribe/TTS acceptance remains deferred.


### Twenty-ninth Orks source: Tristan1231805 Ork catalogue audit

The twenty-ninth pure public Orks source, [Orks : Ork by Tristan1231805](https://40k.armylistnetwork.com/liste-2119187-ork.html), is archived as `tests/fixtures/aln-orks-tristan1231805-2119187-ork.html`. The source page shows modification date **29 December** without a year and retains the CC BY-NC-SA 3.0 notice. Its heading/footer agree at **1,500 points / 89 models / 8 ALN army units**. The parser preserves **15 physical card rows / 15 separate selections / 89 models**; repeated Boyz, Boss de Guerre, Médiko and Fouettard cards remain separate, as do the named leaders/support characters. Every card carries the Orks faction keyword.

Against pinned Orks catalogue revision 10602, **10/15 selections / 44 models are ready**. Ready: Ghazghkull Thraka, both Médiko cards, both Gretchins cards, both Fouettard cards, Chokboyz (four Stormboyz plus its named Boss Nob), Méganobz and Boss de Guerre en Méga-armure. The five blocked cards are the two Boyz (20-model) cards, the two Boss de Guerre cards and Kopters d'la Mort.

The Boyz cards each require 19 ordinary Boy models and one Boss Nob; the pinned catalogue caps the Boy group at 18, and the aggregate Fling' count / named Nob weapon allocation does not give a unique valid selection. The Boss de Guerre cards each exceed the catalogue `Wargear 1` maximum of one with mutually exclusive choices. Kopters remain blocked because Lance-rokettes has no matching option and Kalibr', Kikoup' and Lames kitourn' each have multiple possible composite parents. These issues are not silently bypassed.

**Non-blocking warning visibility.** Both Gretchins cards retain an `ambiguous_enhancement` warning for `[Nuée de Minus] Démineurs attitrés`, because the physical Gretchin bearer is not identified. Boss de Guerre en Méga-armure retains an `unmatched_enhancement` warning for `[Dérouilleurs] Boss à Telatépula`. These three warnings do not currently invalidate the resolver-ready subset, but the resulting partial export should not be described as fully faithful for those enhancements. Dedicated assertions lock the warnings so they cannot silently disappear.

The complete roster is rejected; a diagnostic partial ROSZ contains exactly the ten accepted selections / 44 models and is checked for absent cost/points data. On code/test commit `80a832ff41ceb8a1bf8d90a69be9a2a38497b881`, converter workflow [#53234646677](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53234646677) passed **604/604 tests, 0 failed**, and independent catalogue audit [#53234646724](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53234646724) succeeded. Full per-source evidence: [docs/orks-tristan1231805-twenty-ninth-catalogue-audit.md](orks-tristan1231805-twenty-ninth-catalogue-audit.md). PR #56 remains an open draft stacked after PR #55; manual YellowScribe/TTS acceptance remains deferred.


### Thirtieth Orks source: Ayric Partie du 19/12/2026 catalogue audit

The thirtieth pure public Orks source, [Orks : Partie du 19/12/2026 by Ayric](https://40k.armylistnetwork.com/liste-2121256-partie_du_19_12_2026.html), is archived as `tests/fixtures/aln-orks-ayric-2121256-partie-du-19-12-2026.html`. The source page shows a modification date of **18 December** without a year and retains the CC BY-NC-SA 3.0 notice. Its heading/footer agree at **1,500 points / 49 models / 10 ALN units**. The parser preserves 14 physical card rows / 14 separate selections / 49 models, all with the Orks faction keyword. Two assigned Kamion cards remain separate in the transport section; the two Nobz sizes and each attached leader/support card remain separate source selections.

Against pinned Orks catalogue revision 10602, **8/14 selections / 18 models are ready**: Boss Dresseur sur Squigosaure, two Kamions, Méganobz, Boss de Guerre en Méga-armure, Médiko, five-model Nobz and Kass'Tanks. Six selections remain blocked:
1. Boyz: Kombi-rokette / Fling' / Choppa composite parent allocation and required sibling counts are ambiguous; cannot safely split the unit.
2. Ten-model Nobz: Kombi-rokette and Paire de Krazeuzes unmatched; Krazeuze Kustom and Kikoup' kustom ambiguous.
3. Boss de Guerre: two Wargear 1 selections exceed the catalogue maximum of one.
4. Mek: Outils de Gros Mek source profile conflicts with the named Mek's Toolz catalogue profile in Strength.
5. Kasseurs: the two ALN Marteau kikraz Standard/Chasseur profiles match catalogue Smash Hammer Standard/Hunter. The named Boss Nob has one valid Smash Hammer option, but the five ordinary Tankbustas have no such option in their catalogue model group; the whole card remains blocked.
6. Kopters d'la Mort: Lance-rokettes unmatched; Kalibr', Kikoup' and Lames kitourn' have ambiguous composite parents.

**Strict Kasseurs-only hammer alias.** The source profile alias is configured under the Kasseurs unit with the exact roster fingerprint `Orks : Partie du 19/12/2026 [1500 points]`, 14 selections and 49 models. The alias is not global, so older Cylindrique and other roster resolutions are not affected. The profile match does not imply the five ordinary Kasseurs can select the weapon.

Two non-blocking enhancement warnings remain visible on otherwise ready selections: Boss Dresseur sur Squigosaure has unmatched `[Boss brutes] Tromblon Ratich'`; Boss de Guerre en Méga-armure has unmatched `[Dérouilleurs] Boss à Telatépula`. These warnings do not flip the resolver-ready flag, but the partial export is not lossless for those enhancements. The full roster is rejected; diagnostic partial ROSZ contains exactly eight approved selections / 18 models and no points/costs.

On code/test commit `9556d4298bb52865acc7d7e9814baa45fdd731be`, converter workflow [#53237458754](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53237458754) passed **606/606 tests, 0 failed**, and independent catalogue audit [#53237458756](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53237458756) succeeded. Full per-source evidence: [docs/orks-ayric-2121256-thirtieth-catalogue-audit.md](orks-ayric-2121256-thirtieth-catalogue-audit.md). PR #57 remains an open draft stacked after PR #56; manual YellowScribe/TTS acceptance remains deferred.


### Thirty-first Orks source: Curlli58 2nd semestre 2026 catalogue audit

The thirty-first pure public Orks source, [Orks : 2nd semestre 2026 by Curlli58](https://40k.armylistnetwork.com/liste-2123939-2nd_semestre_2026.html), is archived as `tests/fixtures/aln-orks-curlli58-2123939-second-semestre-2026.html`. The page shows a 26 December modification date (year not displayed), and its CC BY-NC-SA 3.0 notice is retained. The ALN footer records **1,585 points / 47 models / 16 units**; the page heading carries no points bracket. Its 15 physical card rows preserve one [2X] Mekadakka de gros mek row as two separate selections, for **16 selections / 47 models**.

Against pinned Orks catalogue revision 10602, **13/16 selections / 39 models are ready**. Ready: Boss de Guerre, Groboss, Médiko, both Mekadakka cards, Nob Portétendar, Boyz, Boyz Alpagueurs, Kamion, Chokboyz, Méganobz, Boyz sur Squigliers and Kariol' Kitu. Three remain blocked: Gros Mek en Méga-armure (unmatched Fling' kustom), Kasseurs (unmatched Marteau kikraz), and Kanonnière → Gunwagon (the source and catalogue disagree on the mutually exclusive Wargear 5 count, which is max one in the pinned catalogue).

**Strict Squighog profile mapping.** The source's four-model Boyz sur Squigliers unit contains three regular Squighog Boy models and a named Nob sur Squig Krazeur. The two Kipik' profiles match the pinned Stikka ranged/melee profiles; Schlass de grot de selle matches Saddlegit's Shiv; Gueule de Squig matches Squig's Jaws. The three aggregate groups are assigned to the three regular Squighog Boy models. The named Nob remains separate with its Kalibr', Gros kikoup' and Gueule de Squig loadout. This setting is enabled only for the exact `Orks : 2nd semestre 2026` / 16 selections / 47 models fingerprint. Existing Timplaw and Kalel list fingerprints remain unchanged; no faction-wide Squighog alias is introduced.

The complete roster is rejected because of the three blocked selections. A diagnostic point-free ROSZ contains exactly **13 approved selections / 39 models**, uses the pinned Orks catalogue root/revision, and is checked for absent cost/points data. The ALN footer's 1,585 points remain source metadata only.

On the combined code/test commit `19042cd204d66e265ef18a08e98447544ba2a4e8`, converter workflow [#53289910103](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53289910103) passed **608/608 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53289910035](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53289910035) succeeded. Full per-source evidence: [docs/orks-curlli58-second-semester-thirty-first-catalogue-audit.md](orks-curlli58-second-semester-thirty-first-catalogue-audit.md). PR #58 remains an open draft stacked after PR #57; manual YellowScribe/TTS acceptance remains deferred.


### Thirty-second Orks source: Jaquylaships Orks 2000 catalogue audit

The thirty-second pure public Orks source, [Orks : 2000 by Jaquylaships](https://40k.armylistnetwork.com/liste-2124198-2000.html), is archived as tests/fixtures/aln-orks-jaquylaships-2124198-2000.html. The ALN page shows modification date 31 December (year not displayed), and the fixture preserves the CC BY-NC-SA 3.0 notice. The footer records **2,000 points / 83 models / 14 units**. Its 17 physical card rows preserve two [2X] rows (Kamion and Gretchins) as 19 separate selections / 83 models.

Against pinned Orks catalogue revision 10602, **17/19 selections / 79 models are ready**. Ready: Ghazghkull Thraka, all three Boyz cards, Boss de Guerre, Nob Portétendar, Boyz Alpagueurs, Boss Dresseur, both Kamions, both Gretchins, both Meganobz sizes, Nazdreg, Motards de guerre and Kanonnière. Both remaining selections match candidate roots but are blocked by exact option differences:
- **Gros Mek en Méga-armure:** source Fling' kustom does not match the pinned catalogue; [Dérouilleurs] Boss à Telatépula is separately recorded as a non-blocking unmatched enhancement warning.
- **Kopters d'la Mort:** Lance-rokettes has no matching catalogue option. Kalibr', Kikoup' and Lames kitourn' each have ambiguous composite parents. The resolver does not pick an arbitrary parent.

Three non-blocking enhancement warnings remain visible on accepted selections: Boss de Guerre / [Boss brutes] Brutal mais Ruzé, Boss Dresseur / [Boss brutes] Tromblon Ratich', and Gros Mek en Méga-armure / [Dérouilleurs] Boss à Telatépula. No source-specific aliases were added. These warnings do not flip readiness, but the partial archive is not lossless for those enhancements.

The complete roster is rejected because of the two blocked selections. A diagnostic point-free ROSZ contains exactly **17 approved selections / 79 models**, uses the pinned Orks catalogue root/revision and is checked for absent cost/points data. The ALN footer's 2,000 points remain source metadata only.

On code/test commit 1bf969f0263018546c634f54211bb1d42d7c3156, converter workflow [#53307543593](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53307543593) passed **610/610 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53307543543](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53307543543) succeeded. Full per-source evidence: [docs/orks-jaquylaships-2000-thirty-second-catalogue-audit.md](orks-jaquylaships-2000-thirty-second-catalogue-audit.md). PR #59 remains an open draft stacked after PR #58; manual YellowScribe/TTS acceptance remains deferred.


### Thirty-third Orks source: Blaize741 Orks 2000 Pts Fun catalogue audit

The thirty-third pure public Orks source, [Orks : 2000 Pts Fun by Blaize741](https://40k.armylistnetwork.com/liste-2126318-2000_pts_fun.html), is archived as tests/fixtures/aln-orks-blaize741-2126318-2000-pts-fun.html. The page shows the relative edit label "yesterday" at capture time (2 January 2027), rather than a fixed date, and the original CC BY-NC-SA 3.0 notice is retained. The title says 2,000 points; the footer records **1,970 points / 70 models / 11 units**, with 30 points remaining. The parser preserves 15 physical cards / 15 selections / 70 models.

Against pinned Orks catalogue revision 10602, **10/15 selections / 19 models are ready**: Ghazghkull Thraka, Mekadakka de gros mek, Trike Morkitu, Médiko, Boss de Guerre, Bizarboy, Kamion, Gretchins, Mozrog Skragbad and Dred eud' la Mort.

Five selections remain blocked:
1. **Boyz (6):** five Boy models fail the catalogue's nine-model minimum, and the aggregate Fling' ×5 has ambiguous Boy/Nob bearer allocation.
2. **Boyz (20), first card:** nineteen Boy models exceed the catalogue max of 18; Fling' allocation is ambiguous and the named Nob's Fling' kustom / Kikoup' kustom choices do not resolve uniquely. Durboyz enhancement bearer is ambiguous.
3. **Boyz (20), second card:** same 19 Boy / 1 Boss Nob count exceeds max 18; equipment assignments for Fling' ×19 and the named Boss Nob's two custom weapons remain ambiguous.
4. **Boyz sur Squigliers:** Kipik' is unmatched, and Gueule de Squig is ambiguous between a standard Squighog Boy and the Nob on Smasha Squig.
5. **Klat'jet Wazboum:** source model does not resolve uniquely to the Wazbom Blastajet catalogue entry; Kanon krazeur, Méga-kanon wazboum, Double Super fling', Impact blindé and Champs de force de klat'jet remain unmatched. Repérage impulsif is an unmatched enhancement.

Three enhancement warnings remain visible: Boyz (20) / [Marée Verte] Durboyz (ambiguous owner); Boss de Guerre / [Marée Verte] M’as-tu-vu Féroce (unmatched); Klat'jet Wazboum / [Zaviateurs] Repérage impulsif (unmatched). No source-specific aliases are added. These warnings do not flip readiness, but the partial archive is not lossless for those enhancements.

The complete roster is rejected. A diagnostic point-free ROSZ contains exactly **10 approved selections / 19 models**, uses the pinned Orks catalogue root/revision and is checked for absent cost/points data. ALN's 1,970 points remain source metadata only.

On code/test commit 760da1858c03f63c14de1a0ba6407b82144bdecb, converter workflow [#53309125275](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53309125275) passed **612/612 tests, 0 failed, 0 skipped**, and independent catalogue audit [#53309125271](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53309125271) succeeded. Full per-source evidence: [docs/orks-blaize741-2000-pts-fun-thirty-third-catalogue-audit.md](orks-blaize741-2000-pts-fun-thirty-third-catalogue-audit.md). PR #60 remains an open draft stacked after PR #59; manual YellowScribe/TTS acceptance remains deferred.
