# Gab0u51: sixth Orks roster catalogue audit

## Source and pinned catalogue

- Public ALN list: [Orks : 2000 points v11 by Gab0u51](https://40k.armylistnetwork.com/liste-2043253-2000_points_v11.html)
- Archived source fixture: `tests/fixtures/aln-orks-gabou51-2043253-v11.html`
- Source URL, author and CC BY-NC-SA 3.0 attribution: `tests/fixtures/ALN-SOURCES.md`
- Actual ALN footer: **2,000 points / 118 models / 19 unit rows**.
- Pinned catalogue: `tests/fixtures/orks-11e/Orks.cat`, root `Xenos - Orks`, revision 10602.
- Parser coverage: `tests/orks-gabou51-sixth-parser.integration.test.js`
- Resolver coverage: `tests/orks-gabou51-sixth-resolver.integration.test.js`

The parser preserves all 19 source rows, their 118 models, the three distinct 20-model Boyz cards, and named-model `.figs` equipment for Boss Nob, Nob Alpagueur, Kass'Tanks Boss Nob and Nob sur Squig Krazeur. It does not merge repeated cards by unit name.

Points are source metadata only. They are not used to resolve catalogue entries or gear, and no roster or unit point cost is written to ROSZ.

## CI evidence

### Parser fixture, PR #30

- Converter tests: workflow #52885413026, **531 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit: workflow #52885413203 succeeded.
- Squash merge into `feat/all-factions-resolution-v2`: `03604cd48e8817470d107f2a91f1b429fea98092`.

### Resolver audit, PR #31

- Resolver regression: `tests/orks-gabou51-sixth-resolver.integration.test.js`.
- Converter tests on final PR head `18c771e23a9c460aba266865f0205a3f967c52aa`: workflow #52887130178, **534 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit on the same final head: workflow #52887130181 succeeded.
- Permanent integration test filename: `tests/orks-gabou51-sixth-resolver.integration.test.js`; no temporary console snapshot remains.
- Squash merge into `feat/all-factions-resolution-v2`: `693a990fb1cfa12e8421b232fde8d7fa0e0d4c14`.
- The resolver result is **0/19 ready, 19/19 blocked**. This is not a parser failure; it is the current evidence-based outcome against the pinned catalogue.

## Resolver outcome

**0 of 19 selections ready; 19 remain blocked.** Seven expanded selections have no unique top-level catalogue entry through the current routing. The remaining twelve find candidate unit entries, but fail model profile, equipment profile, composition or parent-option checks.

| ALN selection | Candidate catalogue entry | Current issue |
|---|---|---|
| Boss de Guerre en Méga-armure | Warboss in Mega Armour model exists, but no unique top-level unit entry | No full unit route; source T6 vs catalogue T7 |
| Bizarboy | Weirdboy model exists | No unique top-level unit entry |
| Médiko (2 cards) | Painboy model exists | No unique top-level unit entry for either card |
| Boss de Guerre (2 cards) | Warboss | Source T5 vs catalogue T6; equipment options also mismatch |
| Boss Dresseur | Beastboss | Source T5 vs catalogue T6; three equipment options unmatched |
| Nob Portétendar | Bannernob | Source OC6 vs catalogue OC3; weapon options and enhancement unresolved |
| Boyz (3 cards) | Boyz | Each source card has 19 Boy + 1 Boss Nob; catalogue maximum is 18 Boy, and source Nob W2 vs catalogue Nob W3 |
| Boyz Alpagueurs | Beast Snagga Boyz is a related catalogue unit | Source 19+1 model composition includes a named Nob not represented as a selectable model in this unit entry |
| Kamion | Trukk | Gros fling' and Roues kloutées profiles conflict with Dual Big Shoota and Spiked Ram |
| Gretchins | Gretchin | Explicit unit alias now routes to the exact Gretchin root; source T2 / Sv7+ / OC2 still differs from catalogue T2 / Sv6+ / OC1 |
| Kass'Tanks | Tankbustas | Five standard models match Tankbusta; the one Boss Nob is W2 vs catalogue Nob W3; source weapons also differ |
| Méganobz | Meganobz | Fling' kustom has keyword/profile-mode differences from Kustom Shoota; Diskeuz' numeric profile differs from Killsaw |
| Boyz sur Squigliers | Squighog Boyz | Both source model rows are T7; both catalogue model profiles are T6 |
| Chariot d'guerre | Battlewagon model exists | No unique top-level unit route; source T10 vs catalogue T11 |
| Kopters d'la Mort | Deffkoptas | Rokettes de kopter and Lames kitourn' profiles conflict; Kalibr' has two candidate parent paths |

The list above preserves repeated source rows. There are two separate Boss de Guerre cards and two separate Médiko cards, and three separate Boyz cards.

## Exact evidence and why the blockers remain

### Three Boyz cards

Each card has 20 models: 19 ordinary Boyz plus one Boss Nob. The pinned catalogue limits the Boy model to 18 selections. The source Boss Nob profile has two wounds, while the catalogue Nob selected by the current Boyz parent has three wounds. The resolver therefore cannot represent 19 Boy models plus the source Nob as the same legal model composition. No extra Boy is silently dropped and no different Nob parent is guessed.

### Méganobz

The ALN `Fling' kustom` profile is 18", A4, BS5+, S4, AP0, D1 with Rapid Fire 2. The pinned catalogue Kustom Shoota Aimed profile has the same numeric characteristics and Rapid Fire 2, but also has Lethal Hits: non-Monster/Vehicle, which the ALN profile does not list. The catalogue also exposes a separate Point Blank profile (6", D3+3 attacks, N/A, Close-quarters and Torrent) that is not represented in the source row.

The ALN `Diskeuz'` profile is A2, WS4+, S12, AP-3, D2. The pinned Killsaw profile is A3, WS4+, S10, AP-2, D3. The two profiles are not equivalent, so the existing global name similarity is not enough to resolve this gear. The five-model card remains blocked.

### Kass'Tanks

The ALN card has five Kass'Tanks and one named Boss Nob. The five ordinary models match the pinned Tankbusta profile (M6", T5, Sv4+, W2, LD7+, OC1). The source Boss Nob has the same two-wound ALN statline, but the Tankbustas catalogue's mandatory sixth model is a Nob with three wounds. The catalogue's Models group requires exactly six models, with five Tankbustas and one Nob; mapping the source Boss Nob to Tankbusta would violate the five-model limit and erase the named model distinction.

The named Boss Nob's `.figs` block carries Pistolet à rokettes and Smash Hammer. A catalogue composite parent named `Rokkit Pistol, Smash Hammer` exists, but the profiles still differ:
- ALN Pistolet à rokettes: A1, BS5+, S9, AP-2, D3. Catalogue Rokkit Pistol: A1, BS4+, S10, AP-2, D3, Close-quarters.
- ALN Smash Hammer: A2, WS3+, S6, AP-2, D3, Anti-Monster 4+ and Anti-Vehicle 4+. Neither catalogue Smash Hammer mode matches those statistics.
- ALN Lance-rokettes: A D3, BS5+, S9, AP-2, D3. Neither Busta Rokkit Launcha mode matches it.
- ALN Arme de corps à corps: A3, WS3+, S5, AP0, D1. The catalogue Choppa is A4, WS3+, S5, AP-1, D1.

The separate Rokette Pulsa row also remains unmatched. The card therefore stays blocked even though the catalogue has a similarly named composite parent.

### Boyz sur Squigliers

The source gives both the three ordinary Squighog Boyz and the Nob sur Squig Krazeur a Toughness of 7. The pinned catalogue has T6 for both Squighog Boy and Nob on Smasha Squig. The source model profiles conflict with the catalogue, so a model-name alias would be unsafe.

### Other profile conflicts

- Boss de Guerre: both cards route to Warboss as a candidate, but source T5 differs from catalogue T6.
- Boss Dresseur: candidate Beastboss has catalogue T6 while source reports T5.
- Nob Portétendar: candidate Bannernob has catalogue OC3 while source reports OC6.
- Kamion: source Gros fling' and Roues kloutées profiles do not match the candidate Dual Big Shoota and Spiked Ram.
- Gretchins: the new explicit `Gretchins → Gretchin` unit route and existing `Gretchins → Gretchin` model alias identify the exact catalogue target, but source SV7+ / OC2 still differs from catalogue SV6+ / OC1; the selection remains blocked.
- Chariot d'guerre: Battlewagon model exists, but source T10 differs from catalogue T11.

### No unique top-level entry

Bizarboy, both Médiko cards and Chariot d'guerre still lack a unique selectable top-level unit route. Gretchins now routes explicitly to the Gretchin root, which exposes the remaining source T2 / Sv7+ / OC2 versus catalogue T2 / Sv6+ / OC1 profile mismatch. Boyz Alpagueurs also routes to its explicit root, but retains the Nob model and equipment blockers. No unit alias is used to suppress a source/catalogue conflict.

## Export and downstream boundary

The full 19-selection Gab0u51 roster is rejected by the resolver export gate. No subset can be exported from this roster because none of its 19 selections is currently marked ready. No ROSZ archive is claimed for this list. No unit or roster costs are written to ROSZ, and manual YellowScribe import and Tabletop Simulator acceptance remain untested.

## Status

Orks remains **In progress**. Six public source rosters now have parser and/or resolver coverage:
- Vulkan48: 13/15 ready.
- Cocotier62: 1/21 ready.
- Killmut: 13/18 ready.
- Bilhobbit: 12/15 ready.
- Kaos: 9/15 ready.
- Gabou51: 0/19 ready against pinned catalogue revision 10602.

The Gabou51 result is intentionally strict. The new tests preserve the source models and named equipment and ensure that incompatible profiles, missing unit-level catalogue entries and invalid model-count constraints do not become false-positive exports.
