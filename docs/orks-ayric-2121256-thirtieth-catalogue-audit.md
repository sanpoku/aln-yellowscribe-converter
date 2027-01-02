# Ayric "Partie du 19/12/2026": thirtieth Orks source audit

## Source and parser evidence

Source: [Ayric, Orks : Partie du 19/12/2026](https://40k.armylistnetwork.com/liste-2121256-partie_du_19_12_2026.html). The source page identifies Ayric and shows a modification date of **18 December** without stating the year. The fixture was captured on **2 January 2027**. The original ALN CC BY-NC-SA 3.0 notice is retained in the HTML snapshot.

The ALN heading and footer agree at **1,500 points / 49 models / 10 army units**. The page has **14 physical card rows**, all with the Orks faction keyword, and the parser preserves all 14 as separate selections / 49 models. This keeps the two assigned Kamion cards distinct in the transport section, the five- and ten-model Nobz cards separate, and the leader/support cards as independent ALN records instead of folding them into their attached units.

The parser regression locks:
- 14 physical card rows / 14 parsed selections / 49 models.
- The two assigned Kamion cards in the assigned transport section.
- Two separate Nobz sizes, plus separate Médiko, Mek and Boss cards.
- The Boyz Boss Nob's `Kombi-rokette` / `Gros kikoup'` equipment in its named model block.
- The Kass'Tanks and Kasseurs Boss Nob-specific weapon allocations, including the Kasseurs Boss Nob's own `Marteau kikraz`.
- The source's ALN CC BY-NC-SA 3.0 notice.

Fixture: `tests/fixtures/aln-orks-ayric-2121256-partie-du-19-12-2026.html`.

## Catalogue scope and the Kasseurs hammer profiles

The resolver uses pinned **Xenos - Orks** catalogue root ID `a55f-b7b3-6c65-a05f`, revision **10602**. All fourteen source cards match a candidate catalogue unit root; remaining refusals are caused by equipment/model constraints or profile differences, not missing faction routing.

The source's `Marteau kikraz` has two distinct profiles:
- Standard: melee / A3 / WS3+ / S7 / AP-2 / D2.
- Chasseur: melee / A3 / WS3+ / S12 / AP-2 / D3.

These match the pinned catalogue `Smash Hammer - Standard` and `Smash Hammer - Hunter` profiles respectively. The profile mapping is scoped to the `Kasseurs` unit and the exact list fingerprint **`Orks : Partie du 19/12/2026 [1500 points]` / 14 selections / 49 models**. No faction-wide profile alias is added, preserving older roster behavior.

The named Boss Nob has one valid `Smash Hammer` option in its own model equipment group. The five ordinary Tankbustas do **not** expose a `Smash Hammer` option in their catalogue model group, so the Kasseurs card remains blocked. The mapping confirms the weapon profiles but deliberately does not extend the Nob-only option to the five ordinary models.

## Resolver result

**8/14 selections ready: 18 of 49 models.** All fourteen selections have an Orks catalogue candidate. The complete roster is rejected because six selections remain blocked. A diagnostic partial ROSZ is built from exactly the eight ready selections / 18 models and checked against the pinned catalogue. The test verifies the archive contains no `<cost>` elements, no `name="pts"` field, and no roster-total point attributes.

### Accepted selections

1. Boss Dresseur sur Squigosaure (1 model).
2. Kamion (first assigned transport, 1 model).
3. Kamion (second assigned transport, 1 model).
4. Méganobz (2 models).
5. Boss de Guerre en Méga-armure (1 model).
6. Médiko (1 model).
7. Nobz (five-model card).
8. Kass'Tanks (five Tankbustas plus one Boss Nob, 6 models).

### Six blocked selections

1. **Boyz (10 models):** the source combines `Kombi-rokette`, `Fling'` and `Choppa` choices whose catalogue parent/composition constraints are ambiguous. The source's explicit child quantity conflicts with a required sibling in the selected composite parent; the parent choice count cannot be verified and the unit cannot be safely split.
2. **Nobz (10 models):** `Kombi-rokette` and `Paire de Krazeuzes` have no matching catalogue options; `Krazeuze Kustom` and `Kikoup' kustom` remain ambiguous between catalogue alternatives.
3. **Boss de Guerre (1 model):** two selections are made in `Wargear 1`, while the pinned catalogue allows a maximum of one; the resolver does not pick between mutually exclusive alternatives.
4. **Mek (1 model):** source `Outils de Gros Mek` profile conflicts with the named catalogue `Mek's Toolz` option, specifically its Strength characteristic.
5. **Kasseurs (6 models):** the two ALN `Marteau kikraz` profiles match catalogue `Smash Hammer` Standard/Hunter profiles. The named Boss Nob has a valid `Smash Hammer` option, but the five ordinary Tankbustas do not. The resolver does not transfer a Nob-only option to the ordinary models.
6. **Kopters d'la Mort (3 models):** `Lance-rokettes` has no matching catalogue equipment option, while `Kalibr'`, `Kikoup'` and `Lames kitourn'` have ambiguous composite catalogue parents.

### Two non-blocking enhancement warnings

The resolver keeps two enhancement warnings on otherwise accepted selections:
- **Boss Dresseur sur Squigosaure:** unmatched `[Boss brutes] Tromblon Ratich'`.
- **Boss de Guerre en Méga-armure:** unmatched `[Dérouilleurs] Boss à Telatépula`.

These warnings do not currently flip the resolver's `ready` flag. They remain explicit limitations: the partial archive must not be described as fully faithful for these enhancements, and the warning state is preserved in the resolver report. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Automated validation

On code/test commit `9556d4298bb52865acc7d7e9814baa45fdd731be`:
- Converter workflow [#53237458754](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53237458754): **606/606 tests passed**, 0 failed.
- Independent faction catalogue audit [#53237458756](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53237458756): succeeded.

PR [#57](https://github.com/sanpoku/aln-yellowscribe-converter/pull/57) remains an open draft stacked after PR #56. No merge was performed. No points or unit costs are written to ROSZ.

## Next step

Keep the six blocked selections and both enhancement warnings visible. Preserve the Kasseurs hammer profile mapping only under the exact list fingerprint and the Kasseurs unit; do not broaden it globally. Continue the public pure-Orks source audit with a distinct thirty-first roster.
