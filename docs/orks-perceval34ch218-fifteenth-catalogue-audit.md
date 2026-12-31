# Perceval34Ch218 fifteenth pure Orks source: catalogue audit

## Source and parser result

- Public ALN list: [Orks : VROOOM VROOOM MOTHEFUCKA by Perceval34Ch218](https://40k.armylistnetwork.com/liste-2119938-vrooom_vrooom_mothefucka.html).
- Source author: Perceval34Ch218.
- Public page modification date: **15 December** (the year is not shown on the page).
- Page title advertises **2,000 points**, while the actual ALN footer records **1,990 points / 61 models / 11 units**. The footer is the parser's source-of-truth metadata.
- Parser result: **17 separate card records / 61 models**. The footer's 11 unit-row count and the parser's 17 distinct cards are intentionally retained as separate values.
- Archived HTML: tests/fixtures/aln-orks-perceval34ch218-2119938-vrooom-vrooom-mothefucka-v11.html; provenance and the source's CC BY-NC-SA 3.0 notice are recorded in tests/fixtures/ALN-SOURCES.md.
- Permanent parser test: tests/orks-perceval34ch218-fifteenth-parser.integration.test.js.

The parser preserves the exact 17-card order, the two separate three-model Kopters d'la Mort selections, and the named-model equipment blocks for Boss Nob, Nob Alpagueur, the Kass'Tanks Boss Nob and Nob sur Squig Krazeur. It does not collapse repeated cards or redistribute a named model's equipment to ordinary squad members.

## Resolver outcome against pinned Orks catalogue revision 10602

The roster is **not ready for complete export**. The resolver test verifies all 17 source cards are represented in its reports and that the full-export gate rejects the roster. A verified Chariot d'guerre selection now resolves to the pinned Battlewagon entry; the Kariol' Kichass' candidate is explicitly routed to Kill Rig but remains blocked by its invulnerable-save mismatch. This audit does not claim that every other card is ready or that a full roster export exists.

### Chariot d'guerre → Battlewagon

This is a roster-specific mapping, not a global French-name alias. It activates only when the complete source fingerprint matches all three conditions: exact list title "Orks : VROOOM VROOOM MOTHEFUCKA [2000 points]", **17 parsed card selections**, and **61 models**. The rule deliberately does not use point totals.

The source Unit profile is M10 / T11 / Sv3+/6++ / W16 / LD7+ / OC5. The pinned Battlewagon Unit profile is M10" / T11 / Sv3+ / W16 / LD7+ / OC5 / InSv6+. In the explicitly enabled strict save-parity check, ALN's InvSv 6++ and catalogue InSv 6+ normalize to the same invulnerable-save value.

The four source weapon rows match the actual Battlewagon-specific selectable options, not a similarly named generic weapon:

| ALN equipment | Pinned catalogue option | Result |
|---|---|---|
| Gros fling' (2) | Big shoota (2) | Exact profile and quantity |
| Masse Ekrasante | Crushin' Bulk | Exact melee profile |
| Boule kikass | Wreckin' Ball | Exact melee profile |
| Pince katrap' | Grabbin' Klaw | Exact melee profile |

The integration test asserts the conditional route, the model alias, the source save characteristic, the two Big shootas, all three melee options, and ready: true for this card. A diagnostic partial ROSZ built from verified selections contains the exact Battlewagon catalogue entry ID and revision. The archive is checked to contain no cost element, pts cost name, or roster/unit point-total fields.

### Kariol' Kichass' → Kill Rig

The candidate route is also scoped to this exact list fingerprint. The source Unit profile is M10 / T10 / Sv3+/6++ / W16 / LD7+ / OC5. The pinned Kill Rig profile is M10" / T10 / Sv3+ / W16 / LD7+ / OC5, with an InSv characteristic whose value is empty. The source's 6++ therefore has no matching catalogue value. Strict profile parity intentionally keeps the model and the card blocked rather than discarding the source save.

Four weapon rows have directly matching candidate profiles in the pinned catalogue:

- Lobeur Lourd → Eavy Lobba: A3 / BS5+ / S6 / AP0 / D2, Blast 2 and Indirect Fire.
- Boyz bouchers → Butcha Boyz: A4 / WS3+ / S5 / AP-1 / D1, Anti-Monster 4+ and Anti-Vehicle 4+ (translated from the French ALN keywords).
- Cornes et sabots sauvages → Savage Horns and Hooves: A4 / WS4+ / S8 / AP-1 / D3, Extra Attacks and Lance.
- Lames de scie → Saw Blades: A6 / WS3+ / S10 / AP-2 / D2, Cleave 1 and Extra Attacks (the ALN French terms are Abattage 1 and Attaque Bonus).

Kanon kipik' has a numeric and visible keyword candidate in Stikka Kannon, but the existing explicit equipmentProfileBlocks guard remains in place for the additional conditional effect that is not represented by the pinned catalogue profile. No automatic weapon substitution is used to make the loadout appear complete. More importantly, even perfect weapon routing would not clear the independent Unit-profile 6++ mismatch.

## Export and validation boundary

- Complete roster export: **rejected**, because the roster is not fully ready.
- Diagnostic partial ROSZ: generated only from resolver-approved selections and includes the verified Battlewagon. Its XML is reopened in the integration test and checked for the pinned Orks catalogue ID/revision and absence of point-cost data.
- ALN's 1,990-point footer remains source metadata only; it is not serialized and does not influence resolver matching.
- Manual YellowScribe and Tabletop Simulator acceptance: **not performed**; this remains deferred until faction coverage is complete.

The permanent tests are tests/orks-perceval34ch218-fifteenth-parser.integration.test.js and tests/orks-perceval34ch218-fifteenth-resolver.integration.test.js. Validation on code/test commit 6b3135c9a43852944006790c770b67d9e21fdae4:

- Converter suite: **575/575 passed, 0 failed, 0 skipped**, workflow [#53048412056](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53048412056).
- Independent faction catalogue audit: succeeded, workflow [#53048412046](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53048412046).

This is the **fifteenth pure public Orks source** in the coverage series. It is separate from the Dracos121 mixed-faction diagnostic, which remains a distinct Orks / Chaos Knights roster audit in docs/dracos121-mixed-faction-catalogue-audit.md.
