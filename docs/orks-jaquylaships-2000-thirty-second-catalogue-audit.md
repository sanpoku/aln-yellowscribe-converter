# Jaquylaships "Orks : 2000": thirty-second Orks source audit

## Source and provenance

Source: [Jaquylaships, Orks : 2000](https://40k.armylistnetwork.com/liste-2124198-2000.html). The source title is Orks : 2000 [2000 points]; the author shown is **Jaquylaships**. The ALN page says it was modified on **31 December**, without stating the year. The fixture was captured on **2 January 2027**. The original ALN CC BY-NC-SA 3.0 license notice is retained in the HTML snapshot.

The ALN footer records **2,000 points / 83 models / 14 ALN units**. The page contains **17 physical card rows**; two rows marked [2X] (Kamion and Gretchins) expand into separate source selections. The parser preserves **19 selections / 83 models**, all with the Orks faction keyword. The three Boyz cards, two assigned Kamions, two Gretchins selections and two different Meganobz sizes remain independent selections.

Fixture: tests/fixtures/aln-orks-jaquylaships-2124198-2000.html.

## Parser regression coverage

The parser test locks:
- Exact title, footer points, model count and source ALN unit count.
- 17 physical card rows and 19 expanded selections, with an exact name order and model-count sequence.
- Orks faction keyword on all selections.
- Three separate ten-model Boyz cards, each retaining the named Boss Nob's Kombi-karbo and Kikoup' kustom equipment separately from the nine Boyz.
- Separate attached Boss de Guerre (leader) and Nob Portétendar (support) records.
- The Boyz Alpagueurs named Nob Alpagueur equipment.
- Two [2X] Kamion and two [2X] Gretchins cards as separate selections.
- Five- and three-model Meganobz cards as distinct groups.
- Motards de guerre's two Warbikers and named Boss Nob composition, including the Boss Nob's Double Kombi-rokette and Kikoup' kustom.
- Kopters' four aggregate equipment rows, including Lance-rokettes and the three ambiguous labels.
- The footer's **2,000 / 83 / 14** fields.

No source-specific alias was introduced for this list.

## Catalogue and resolver result

The resolver uses pinned **Xenos - Orks** catalogue root ID a55f-b7b3-6c65-a05f, revision **10602**. All nineteen source selections match candidate catalogue unit roots.

**17/19 selections are ready, covering 79 of 83 models.**

Ready selections:
- Ghazghkull Thraka
- Boyz ×3
- Boss de Guerre
- Nob Portétendar
- Boyz Alpagueurs
- Boss Dresseur
- Kamion ×2
- Gretchins ×2
- Méganobz (5)
- Nazdreg
- Méganobz (3)
- Motards de guerre
- Kanonnière

**Two selections remain blocked:**

1. **Gros Mek en Méga-armure:** the source's Fling' kustom has no matching equipment option in the pinned catalogue. Its [Dérouilleurs] Boss à Telatépula enhancement is also unmatched. The enhancement is preserved as a warning; the equipment mismatch blocks readiness.
2. **Kopters d'la Mort:** Lance-rokettes is unmatched. The source's Kalibr', Kikoup' and Lames kitourn' each match more than one candidate composite parent, so the resolver refuses to infer which catalogue bundle owns the equipment.

The resolver also records three non-blocking enhancement warnings on otherwise accepted selections:
- Boss de Guerre: [Boss brutes] Brutal mais Ruzé.
- Boss Dresseur: [Boss brutes] Tromblon Ratich'.
- Gros Mek en Méga-armure: [Dérouilleurs] Boss à Telatépula.

These warnings do not flip the resolver's ready flag, but the partial archive must not be described as lossless for those enhancements. No matching enhancement selection is present in the pinned catalogue.

The full roster is rejected because two selections are blocked. The diagnostic partial ROSZ contains **exactly 17 approved selections / 79 models**, is checked against the pinned Orks catalogue root and revision, and is verified to contain no cost elements, no pts field, and no roster-total point attributes. ALN's 2,000 points are source metadata only; unit or roster costs are not serialized to ROSZ.

## Automated validation

On code/test commit 1bf969f0263018546c634f54211bb1d42d7c3156:
- Converter workflow [#53307543593](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53307543593) passed **610/610 tests, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53307543543](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53307543543) succeeded.

PR [#59](https://github.com/sanpoku/aln-yellowscribe-converter/pull/59) remains an open draft stacked after PR #58. No merge was performed. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Next step

Keep both equipment blockers and all three enhancement warnings explicit. Do not introduce global Kopters or Big Mek aliases from this single roster. Continue with a distinct thirty-third pure Orks source.
