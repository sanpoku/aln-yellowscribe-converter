# Chaos Space Marines and allied Chaos Knights ALN mapping candidates

## Source and catalogue provenance

The source-backed fixture is the public Fandolita roster [Chaos Space Marines : Liste csm](https://40k.armylistnetwork.com/liste-1933086-liste_csm.html). The archived ALN table is `tests/fixtures/aln-chaos-space-marines-2000pt.html`; its URL and author are recorded in `tests/fixtures/ALN-SOURCES.md`. The source page carries ALN's site-wide Creative Commons Attribution-NonCommercial-ShareAlike 3.0 notice (CC BY-NC-SA 3.0). The fixture was refreshed from the public page on 24 December 2026 after the earlier archived snapshot was found to be stale.

The CSM catalogue pack is pinned in `tests/fixtures/chaos-space-marines-11e/`, and the Chaos Knights root/library pack is pinned in `tests/fixtures/chaos-knights-11e/`. The shared Warhammer 40,000 game-system snapshot is reused from `tests/fixtures/chaos-daemons-11e/`. All are from [wn-mitch/40kdc-data](https://github.com/wn-mitch/40kdc-data), source commit `3020ada1eab676da822502293880cc0828835bc8`; each catalogue fixture directory records the CC BY 4.0 attribution in its `ATTRIBUTION.md`.

## Roster structure and multi-faction routing

The current ALN page contains **2,000 points / 15 card records / 59 models**. Its footer allocates 1,860 points to Chaos Space Marines and 140 points to Chaos Knights. Fourteen CSM cards route to the Chaos Space Marines root; the single Dogue Brigand routes to the Chaos Knights root. The test verifies both root catalogues are selected in one list, each record is assigned to the correct root, and all 15 cards match a top-level catalogue entry.

The source roster includes two separate ten-model Cultist Mob cards. Each is parsed as one Cultist Champion plus nine ordinary Chaos Cultists. The nine Autopistols and nine Brutal assault weapons are explicitly assigned to the nine Chaos Cultists, while the Champion keeps its own one-of-each equipment. Both repeated cards resolve independently.

## Ready selections

The pinned resolver currently marks **4/15 cards fully ready**:

| ALN card | Routed catalogue | Result |
|---|---|---|
| Bande de Cultistes (first card) | Chaos Space Marines / Cultist Mob | Ready; Champion plus nine standard Cultists with separate equipment ownership |
| Bande de Cultistes (second card) | Chaos Space Marines / Cultist Mob | Ready; retained as a distinct repeated card |
| Possédés | Chaos Space Marines / Possessed | Ready; ten models |
| Dogue Brigand | Chaos Knights / War Dog Brigand | Ready; Armoured feet, Avenger chaincannon, Daemonbreath spear and Diabolus heavy stubber |

The other **11/15 cards remain blocked** by direct profile conflicts or weapon-profile differences. These are not treated as translation gaps that a name alias can override.

## Intentional profile and weapon blockers

| ALN card | Pinned catalogue evidence | Why it remains blocked |
|---|---|---|
| Abaddon le Fléau | Abaddon the Despoiler: T6 | ALN lists T5 |
| Haarken Worldclaimer | Haarken Worldclaimer: T5 | ALN lists T4 |
| Huron Blackheart | Huron Blackheart: T6 | ALN lists T4 |
| Maître de la Possession | Master of Possession: T5 | ALN lists T4 |
| Seigneur de la Discorde sur Métarôdeur | Lord Discordant on Helstalker | The ALN Bolt Pistol row is S4 / AP0; the catalogue Bolt Pistol is S5 / AP−1 |
| Techmancien | Warpsmith: T5 | ALN lists T4 |
| Légionnaires | Legionary: T5 | ALN lists T4 |
| Escouade Terminator du Chaos | Chaos Terminator: T6 | ALN lists T5 |
| Rapaces | Raptor: T5 | ALN lists T4 |
| Predator Annihilator du Chaos | Chaos Predator Annihilator: OC3 | ALN lists OC4 |
| Profanateur | Defiler: M12 / T11 / W18 | ALN lists M8 / T10 / W14 |

The regression test explicitly confirms Abaddon's T5-versus-T6 contradiction using the pinned catalogue Unit profile and verifies that `unitProfileMatches` rejects it. The Lord Discordant's sidearm is also deliberately left unresolved: matching the translated name alone would conceal the weapon-profile conflict.

## Mixed-faction ROSZ export boundary

The full 15-card Fandolita roster is **not exportable** while eleven records remain blocked by source/catalogue characteristic and weapon-profile conflicts.

A diagnostic subset containing **four verified selections** serializes across two forces in one ROSZ archive:
- Chaos Space Marines root: three ready selections (two Cultist Mob cards and Possessed), catalogue ID `c8da-e875-58f7-f6d6`, revision 10602.
- Chaos Knights root: the ready War Dog Brigand, catalogue ID `46d8-abc8-ef3a-9f85`, revision 10602.

The integration test reopens the archive, checks the two force roots and revisions, and compares each force's exported top-level selections with the corresponding ready resolver reports. The full-list gate remains closed; this four-selection archive is only a diagnostic subset.

## Validation status

The Fandolita mixed-list case is covered by `tests/chaos-space-marines-mixed-catalogue.integration.test.js`; the separate Wulfrik_pastis V11 list is documented in [the CSM V11 mapping report](chaos-space-marines-v11-mapping-candidates.md) and tested by `tests/chaos-space-marines-v11-catalogue.integration.test.js`. The full branch workflow passed on test commit `3ab4bf41ba1abe577862f63c6a459c54ab8f8ca8`: **323 tests passed, 0 failed** ([GitHub Actions #51873363482](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51873363482)).

Chaos Space Marines and Chaos Knights both remain **In progress**. This mixed list is a tested sample, not exhaustive faction coverage. The complete force is intentionally not exported while 11 card records remain unresolved. YellowScribe and Tabletop Simulator acceptance is still deferred until the faction mappings are technically complete.
