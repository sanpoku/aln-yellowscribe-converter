# Babork Dread Mob twenty-third Orks source: catalogue audit

## Source and provenance

- Public ALN list: [Dread Mob V11 by Babork](https://40k.armylistnetwork.com/liste-2023462-dread_mob_v11.html).
- Author shown by the page: Babork.
- Page modification date: 11 June (year not displayed).
- Captured: 1 January 2027.
- Heading: **2,000 points**.
- Actual ALN footer: **1,915 points / 84 models / 12 army units**, with **85 points remaining**.
- Physical card rows: **12**, all preserved separately.
- Archived source: `tests/fixtures/aln-orks-babork-2023462-dread-mob-v11.html`.
- Licence notice: ALN CC BY-NC-SA 3.0; source URL, author and capture metadata are recorded in `tests/fixtures/ALN-SOURCES.md`.

The parser preserves the title/footer discrepancy as source metadata. It is never used to infer equipment or written to YellowScribe/TTS ROSZ.

## Pinned catalogue

- Root: `Xenos - Orks`.
- Catalogue ID: `a55f-b7b3-6c65-a05f`.
- Catalogue revision: `10602`.
- Fixture inputs: `tests/fixtures/orks-11e/Orks.cat` and `Warhammer 40,000.gst`.

## Parser verification

The permanent parser regression verifies:

- Exact title and footer total (2,000-point heading / 1,915-point footer).
- 12 expanded selections and 84 models.
- Exact card order: Ghazghkull Thraka (2), Zodgrod Wortsnagga, Bigboss, Bizarboy, Médiko, Mek, Boyz (10), Boyz (16), Boyz (20), Gretchins (20), Gretchins (10), Krabouilleur.
- Ghazghkull Thraka + Makari as distinct model profiles.
- Boyz compositions: nine ordinary Boyz + one Boss Nob, fifteen + one, and nineteen + one.
- Both Gretchins card sizes (20 and 10).
- Krabouilleur: 30-wound model profile and all eight weapon profiles, including Kanon d'la mort (Strength 14) and Méga-kikoup' - Frappe (Damage 10).

Parser test: `tests/orks-babork-dread-mob-twenty-third-parser.integration.test.js`.

## Resolver result

**1 of 12 selections ready; 1 of 84 source models approved.** Ten selections have a candidate root; two selections are unmatched.

| ALN selection | Candidate catalogue entry | Models resolved | Result |
|---|---|---:|---|
| Ghazghkull Thraka (2) | Ghazghkull Thraka | 0 | Blocked: model profile, Makari child match and equipment |
| Zodgrod Wortsnagga | Zodgrod Wortsnagga | 1 | **Ready** |
| Bigboss | Big Mek | 1 | Blocked: unmatched equipment |
| Bizarboy | No unique root | 0 | `unit_not_found` |
| Médiko | No unique root | 0 | `unit_not_found` |
| Mek | Mek | 1 | Blocked: two weapon profile conflicts |
| Boyz (10) | Boyz | 9 | Blocked: Boss Nob profile/equipment and Models group minimum |
| Boyz (16) | Boyz | 15 | Blocked: Boss Nob profile/equipment and composition |
| Boyz (20) | Boyz | 19 | Blocked: Boss Nob profile/equipment and Boy maximum 18 |
| Gretchins (20) | Gretchin | 0 | Blocked: source statline conflicts with catalogue |
| Gretchins (10) | Gretchin | 0 | Blocked: source statline and equipment mismatch |
| Krabouilleur | Stompa | 1 | Blocked: five unmatched weapon options, ambiguous Big shoota parent quantity and Wargear 1 constraint |

### Exact blockers

**Ghazghkull Thraka + Makari.** ALN Ghazghkull is M5 / T6 / Sv2+ / W10 / 4++, while the pinned catalogue profile is M8" / T10 / Sv2+ / W16 / 4+. Makari has no unique child-model match, and model-specific ALN equipment is not assignable to a unique catalogue child. The source/canonical model count does not reconcile, so neither the character nor the full two-model selection is exported.

**Zodgrod Wortsnagga.** Exact root, model and equipment resolve. This is the only ready selection and contributes exactly one approved model.

**Bigboss.** The top-level route is matched to Big Mek, and a single model is selected, but one source equipment option does not match the pinned catalogue. The unit remains blocked.

**Bizarboy and Médiko.** Both return `unit_not_found`. The resolver finds no unique top-level catalogue entry. No proxied psyker or support character is substituted.

**Mek.** The root is matched, but two ALN weapon profiles conflict with their named catalogue options. No profile alias is added based on the French label alone.

**Boyz (10 / 16 / 20).** All three physical selections route to the Boyz catalogue root. Each has a Boss Nob profile mismatch (ALN W2 versus catalogue W3) and unresolved model-specific equipment. The ordinary Boy counts resolve to 9, 15 and 19. The 10-model selection fails the catalogue Models group minimum of 10 with only nine ordinary models resolved; the 20-model selection exceeds the catalogue Boy maximum of 18 with nineteen ordinary models. The 16-model selection also remains blocked because the named Boss Nob and its equipment are not uniquely resolved. No equipment is redistributed to make the unit satisfy the catalogue groups.

**Gretchins (20 / 10).** The ALN model profile is Sv7+ / OC2, while the pinned catalogue model is Sv6+ / OC1. The ten-model card also has unmatched equipment options. Both remain blocked; the 20-model count does not override the statline mismatch.

**Krabouilleur → Stompa.** The unit root and one Stompa model are identified. Five weapon/equipment options do not match exact catalogue choices. The source's Big shoota is a composite child selection whose quantity does not determine an exact parent-selection count, and catalogue Wargear 1 requires at least one selection. The resolver retains these parent/quantity constraints rather than silently assigning the weapon.

## ROSZ export gate

- Candidate root matches: **10 / 12**.
- Ready selections: **1 / 12**.
- Approved models: **1 / 84**.
- Complete 12-card roster: **rejected**.
- Diagnostic partial ROSZ: exactly **one selection, Zodgrod Wortsnagga**.
- Serializer regression reopens the archive and rejects any `<cost` element, `name="pts"` field or `pointsTotal` / `totalPoints` / `rosterPoints` attribute.
- ALN points are not serialized into the archive.

Resolver test: `tests/orks-babork-dread-mob-twenty-third-resolver.integration.test.js`. It asserts the exact ready set, the eleven blocked selections, the two `unit_not_found` selections, one approved model and the point-free archive boundary.

## CI validation

Validated code/test commit: `53e3d7c77b4a5d549946e5c2053448e520a8a87e`.

- Converter workflow [#53205806861](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53205806861): **592/592 passed, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53205806868](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53205806868): **success**.

This is a fixture-specific audit. It does not mark the Orks faction complete and does not establish manual YellowScribe or Tabletop Simulator acceptance.
