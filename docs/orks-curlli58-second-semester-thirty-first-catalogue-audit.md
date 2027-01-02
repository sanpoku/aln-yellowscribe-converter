# Curlli58 "2nd semestre 2026": thirty-first Orks source audit

## Source and parser evidence

Source: [Curlli58, Orks : 2nd semestre 2026](https://40k.armylistnetwork.com/liste-2123939-2nd_semestre_2026.html). The source page identifies Curlli58 and shows a modification date of **26 December** without stating the year. The fixture was captured on **2 January 2027**. The original ALN CC BY-NC-SA 3.0 notice is retained in the HTML snapshot.

The ALN page title does not contain a points bracket. Its footer records **1,585 points / 47 models / 16 units**. The page contains **15 physical card rows**; one row, `[2X] Mekadakka de gros mek`, expands into two separate one-model selections. The parser therefore preserves **16 selections / 47 models**, all carrying the Orks faction keyword. The repeated Mekadakka cards remain individually selectable and individually auditable.

The parser regression locks:
- 15 physical card rows and 16 expanded selections.
- The exact 16-selection order and model counts (1, 1, 1, 1, 1, 1, 1, 10, 10, 1, 5, 6, 2, 4, 1, 1).
- 47 total models and the separate footer fields (1,585 points / 47 models / 16 units).
- Orks faction keyword on every selection.
- The two independent Mekadakka de gros mek records after expanding [2X].
- Boyz sur Squigliers model breakdown: three regular Boyz sur Squigliers plus one named Nob sur Squig Krazeur; the Nob's Kalibr', Gros kikoup' and Gueule de Squig remain in the named model equipment block.
- The separate ALN profiles for Kipik' (ranged and melee), Schlass de grot de selle and Gueule de Squig.

Fixture: `tests/fixtures/aln-orks-curlli58-2123939-second-semestre-2026.html`.

## Catalogue scope and the Squighog mapping

The resolver uses pinned **Xenos - Orks** catalogue root ID `a55f-b7b3-6c65-a05f`, revision **10602**. All sixteen selections match candidate catalogue unit roots. The remaining refusals concern exact equipment or catalogue composition constraints, not missing faction routing.

The four-model Boyz sur Squigliers card comprises three standard Squighog Boy models and one separately named Nob sur Squig Krazeur. The source's three weapon lines on the ordinary models map to these pinned catalogue profiles:
- `Kipik' - Tir` → `Stikka` ranged profile: 9" / A1 / BS5+ / S5 / AP-1 / D2, Assault and Anti-Monster/Vehicle 4+.
- `Kipik' - Mêlée` → `Stikka` melee profile: Melee / A3 / WS3+ / S5 / AP-1 / D2, Anti-Monster/Vehicle 4+.
- `Schlass de grot de selle` → `Saddlegit's Shiv`: 9" / A1 / BS4+ / S3 / AP0 / D1, Assault.
- `Gueule de Squig` → `Squig's Jaws`: Melee / A3 / WS4+ / S6 / AP-1 / D2, Extra Attacks.

A conditional setting is scoped to the exact source signature:
- Title: `Orks : 2nd semestre 2026`
- Expanded selections: **16**
- Model count: **47**

Within this signature only, the configuration maps `Kipik' → Stikka`, `Schlass de grot de selle → Saddlegit's Shiv` and `Gueule de Squig → Squig's Jaws`. The latter two aggregate groups are assigned to the three `Squighog Boy` models. The named Nob remains separately equipped with Slugga, Big Choppa and Squig's Jaws. The existing Timplaw and Kalel Speed fingerprints are preserved; no faction-wide Squighog alias is introduced.

The resolver integration test asserts this exact distribution:
- Squighog Boy ×3: Saddlegit's Shiv ×3, Squig's Jaws ×3, Stikka ×3.
- Nob on Smasha Squig ×1: Slugga ×1, Big Choppa ×1, Squig's Jaws ×1.

## Resolver result

**13/16 selections ready: 39 of 47 models.**

Ready selections:
- Boss de Guerre
- Groboss
- Médiko
- Mekadakka de gros mek ×2
- Nob Portétendar
- Boyz
- Boyz Alpagueurs
- Kamion
- Chokboyz
- Méganobz
- Boyz sur Squigliers
- Kariol' Kitu

**Three selections remain blocked:**
1. **Gros Mek en Méga-armure:** the source's `Fling' kustom` does not match the pinned catalogue's available equipment option.
2. **Kasseurs:** the source's `Marteau kikraz` has no matching catalogue option. The rest of the selection's model/equipment data resolves; no alias is inferred from the similarly named but differently allocated Kasseurs equipment.
3. **Kanonnière → Gunwagon:** two source choices are recorded under catalogue `Wargear 5`, whose pinned constraint permits only one. The resolver does not choose a parent option arbitrarily.

The full sixteen-selection roster remains rejected because these three cards are blocked. A diagnostic partial ROSZ contains **exactly the 13 ready selections / 39 models** and is checked against the pinned Orks catalogue root and revision. The test verifies there are no `<cost>` elements, no `name="pts"` field, and no roster-total point attributes. The ALN footer's 1,585 points remain source metadata only.

## Automated validation

On the combined code/test commit `19042cd204d66e265ef18a08e98447544ba2a4e8`, stacked after PR #57:
- Converter workflow [#53289910103](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53289910103): validation is being run against the combined Ayric + Curlli tree.
- Independent faction catalogue audit [#53289910035](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53289910035): validation is being run against the combined Ayric + Curlli tree.

The standalone Curlli implementation on its earlier pre-stack commit `6c423c29afd3af8c4186d478f3870a3a629a693a` previously passed **606/606 tests**, with the independent faction catalogue audit succeeding. The combined Ayric + Curlli branch is the authoritative PR head and is revalidated separately.

PR [#58](https://github.com/sanpoku/aln-yellowscribe-converter/pull/58) remains an open draft stacked after PR #57. No merge was performed. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Next step

Keep the three blocked selections explicit until exact profiles and catalogue composition are confirmed. Continue with a distinct thirty-second pure Orks source; keep the Curlli Squighog mapping limited to its exact 16-selection / 47-model list signature.
