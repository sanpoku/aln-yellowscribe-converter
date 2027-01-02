# Blaize741 "Orks : 2000 Pts Fun": thirty-third Orks source audit

## Source and provenance

Source: [Blaize741, Orks : 2000 Pts Fun](https://40k.armylistnetwork.com/liste-2126318-2000_pts_fun.html). The source title is Orks : 2000 Pts Fun [2000 points]; the author shown is **Blaize741**. The ALN page uses the relative modification label **"yesterday"** when captured on **2 January 2027**, rather than a fixed calendar date. The original ALN CC BY-NC-SA 3.0 license notice is retained in the HTML snapshot.

The heading indicates 2,000 points, but the footer records **1,970 points / 70 models / 11 ALN units**, with 30 points remaining. The source has **15 physical card rows / 15 expanded selections / 70 models** and every card carries the Orks faction keyword.

Fixture: tests/fixtures/aln-orks-blaize741-2126318-2000-pts-fun.html.

## Parser regression coverage

The parser test locks:
- Exact list title, footer points, remaining points, model count and source ALN unit count.
- 15 physical card rows / 15 selections / 70 models, with exact source order and model counts.
- Orks faction keyword on all selections.
- Three separate Boyz cards: one six-model group and two twenty-model groups.
- The six-model Boyz Boss Nob's Kombi-karbo and Kikoup' kustom kept in its named model equipment block.
- Both twenty-model Boyz Boss Nob loadouts kept as named-model Fling' kustom ×2 and Kikoup' kustom ×2, rather than folded into the nineteen Boyz' aggregate gear.
- Mekadakka de gros mek and Trike Morkitu weapon-profile rows, including the multiple Jet kitu and Pince Kichop' modes.
- Boyz sur Squigliers' two Kipik' profiles and aggregate Schlass de grot de selle / Gueule de Squig loadout.
- Gretchins ten-model equipment and the Dred eud' la Mort Pinces de dread / Pince en rab' combination.

## Catalogue and resolver result

The resolver uses pinned **Xenos - Orks** catalogue root ID a55f-b7b3-6c65-a05f, revision **10602**. All fifteen source selections match candidate catalogue unit roots.

**10/15 selections are ready, covering 19 of 70 models.**

Ready selections:
- Ghazghkull Thraka
- Mekadakka de gros mek
- Trike Morkitu
- Médiko
- Boss de Guerre
- Bizarboy
- Kamion
- Gretchins
- Mozrog Skragbad
- Dred eud' la Mort

**Five selections remain blocked:**

1. **Boyz (6):** the card has five regular Boy models and one Boss Nob. Five Boy models fail the pinned catalogue's nine-model minimum for the Boy selection, and the aggregate Fling' ×5 is ambiguous between Boy and Nob bearers.
2. **Boyz (20), first card:** nineteen regular Boy models exceed the pinned catalogue maximum of 18. The aggregate Fling' ×19 allocation is ambiguous, and the Boss Nob's Fling' kustom / Kikoup' kustom ×2 configuration is not uniquely selectable. The [Marée Verte] Durboyz enhancement has no uniquely identified physical bearer and remains an ambiguous warning.
3. **Boyz (20), second card:** the same 19-Boy / 1-Nob composition exceeds the catalogue Boy cap of 18. The named Boss Nob's Fling' kustom / Kikoup' kustom equipment and aggregate Fling' count cannot be mapped to one unique legal catalogue loadout.
4. **Boyz sur Squigliers (4):** the source's Kipik' option has no matching catalogue model equipment entry. Gueule de Squig is ambiguous between the regular Squighog Boy and the named Nob on Smasha Squig. No existing source-specific mapping was broadened from another list.
5. **Klat'jet Wazboum:** the resolver cannot establish a unique catalogue model composition for the source unit. Kanon krazeur, Méga-kanon wazboum, Double Super fling', Impact blindé and Champs de force de klat'jet have no matching catalogue equipment entries. The [Zaviateurs] Repérage impulsif enhancement is unmatched. The card remains blocked rather than being forced to Wazbom Blastajet with guessed equipment.

Three enhancement warnings remain visible:
- Boyz (20), first card: ambiguous [Marée Verte] Durboyz bearer.
- Boss de Guerre: unmatched [Marée Verte] M’as-tu-vu Féroce.
- Klat'jet Wazboum: unmatched [Zaviateurs] Repérage impulsif.

These warnings do not turn an otherwise ready card into a failed selection, but their effects are not serialized into the diagnostic partial export. No new alias was introduced for this source.

The complete roster is rejected because five selections are blocked. The diagnostic partial ROSZ contains **exactly 10 approved selections / 19 models**, is checked against the pinned Orks catalogue root and revision, and is verified to contain no cost elements, no pts field and no roster-total point attributes. ALN's 1,970 footer points and 30 points remaining are source metadata only; unit or roster costs are not serialized to ROSZ.

## Automated validation

On code/test commit 760da1858c03f63c14de1a0ba6407b82144bdecb:
- Converter workflow [#53309125275](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53309125275) passed **612/612 tests, 0 failed, 0 skipped**.
- Independent faction catalogue audit [#53309125271](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/53309125271) succeeded.

PR [#60](https://github.com/sanpoku/aln-yellowscribe-converter/pull/60) remains an open draft stacked after PR #59. No merge was performed. Manual YellowScribe/Tabletop Simulator acceptance has not been performed.

## Next step

Keep the five blocked cards and all three enhancement warnings explicit. Do not infer a 20-model Boyz exception, or add a global Kopters / Klat'jet mapping. Continue with a distinct thirty-fourth pure Orks source.
