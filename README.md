# ALN → YellowScribe converter

A small Node.js web app that reads a public Warhammer 40,000 army-list page from Army List Network and creates a BattleScribe ROSZ archive for YellowScribe.

## Run locally

    npm install
    npm start

Open http://localhost:3000.

## Deploy on Render

- Build command: `npm install`
- Start command: `npm start`
- Health check: `/healthz`
- Runtime: Node
- Region: Frankfurt

## Catalogue-driven export

The exporter now builds model and equipment selections from faction catalogue definitions rather than assuming every roster is a single flat unit selection. It supports the following catalogue mappings:

- Dark Angels (selected units in the current test roster)
- Aeldari (Avatar of Khaine, Kharseth, Autarch, Guardian Defenders with Heavy Weapon Platform, Storm Guardians with Serpent's Scale Platform, Wraithguard and Starfangs)
- Adeptus Custodes (initial public-list slices covering Sentinel Guard, Allarus, Trajann, Shield-Captain on Dawneagle, Blade Champion, Custodian Guard, Aquilon Terminators, Prosecutors, Witchseekers, Wardens, Venatari, Vertus Praetors, Caladius, Galatus, Achillus, Telemon, Knight-Centura and Vigilators)
- Necrons (initial public-list slice covering 14 unit types, including Imotekh, Nekrosor Ammentar, Skorpekh and Ophydian Destroyers, Lychguard, Lokhust units, Plasmancer and Canoptek Reanimator)

The Aeldari mappings preserve the NewRecruit hierarchy for multi-model units, including distinct platform models and their weapon selections. The Dark Angels path also preserves squad model groups and nested weapon upgrades.

### Adeptus Custodes: initial technical slices

Four source-backed ALN fixtures now cover 33 roster records across 18 distinct Custodes unit types. They exercise both the newer structural ALN card layout and the older table-based layout, and resolve automatically against the pinned 11th-edition Custodes catalogue using built-in French ALN aliases.

Coverage includes Sentinel Guard Sodality, Allarus with Guardian Spear and Castellan Axe loadouts, Trajann Valoris, Shield-Captain on Dawneagle Jetbike, Blade Champion, Custodian Guard Sodality, Aquilon Terminators with Solarite Power Gauntlets, Prosecutors, Witchseekers, Custodian Wardens, Venatari, Vertus Praetors, Caladius, Contemptor-Galatus, Contemptor-Achillus, Telemon, Knight-Centura and Vigilator Squad. The tests include default Witchseeker equipment, repeated Venatari and Caladius entries, alternate Telemon wargear, the three-profile Vaultswords, and the ranged/melee Dreadspear.

Multi-profile matching requires every ranged/melee profile belonging to one ALN weapon to match the same catalogue option, preventing partial-profile false positives. Legacy equipment lines are split into individual counted selections, and trailing model counts are removed from legacy unit names while original headings are retained. When legacy data has no explicit model breakdown, the resolver uses a single catalogue model type only if that unit entry exposes exactly one model type; ambiguous multi-model entries remain blocked. The parser prefers the declared ALN army heading for faction identification, which correctly identifies mixed Custodes/Anathema Psykana lists as Adeptus Custodes. Two enhancements not exposed as model-level catalogue options are preserved as notes.

Some ALN cards omit characteristic-profile tables. The parser reports missing source characteristics instead of inventing statistics. These are initial roster slices, not complete Adeptus Custodes coverage or YellowScribe/TTS acceptance.

### Necrons: initial technical slice

One source-backed ALN fixture now exercises 18 roster records across 14 distinct Necron unit types against the pinned 11th-edition Necrons catalogue. It covers Imotekh the Stormlord, Nekrosor Ammentar, Skorpekh Lord, Flayed Ones, Ophydian and Skorpekh Destroyers, Lychguard, Overlord with Translocation Shroud, Canoptek Scarab Swarms, Lokhust Destroyers and Lord, Lokhust Heavy Destroyers, Plasmancer and Canoptek Reanimator.

The parser recognizes four `Meneur` entries and one `Appui` support entry. Plasmacyte is resolved as a selectable catalogue wargear option on Ophydian and Skorpekh Destroyers, preserving its one- and two-model counts without inventing separate catalogue models. Seventeen of the eighteen roster records resolve. The Tetrarch remains deliberately blocked because this ALN card requests a Tachyon arrow and an Ankh of the Destroyer enhancement that are not selectable on the pinned 11th-edition Overlord-with-Translocation-Shroud entry. The resolver does not silently discard either choice.

The card values sum to 1,995 points; the ALN list is titled 2,000 points. This is a first Necron slice, not complete faction coverage or YellowScribe/TTS acceptance.

## Faction catalogue coverage

The experimental automatic source registry indexes 37 Warhammer 40,000 11th-edition catalogue roots from the community-maintained [40kdc-data](https://github.com/wn-mitch/40kdc-data) project. ArmyBridge downloads the pinned BattleScribe archive on demand, verifies its SHA-256 digest, selects the root catalogue from the ALN faction keywords, and keeps the remaining faction catalogues available as linked dependencies. This is necessary for chapter catalogues that refer to entries in the shared Space Marines catalogue. The shared pack is parsed once per server process; chapter catalogues retain their own root and import the common Space Marines root through BattleScribe's `importRootEntries` links, preserving valid roster paths.

The source data is licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution: Alpaca Software and 40kdc community contributors. The loader is pinned to release `bsdata-v1.6.2` (source commit `3020ada1eab676da822502293880cc0828835bc8`) and verifies archive SHA-256 `2660e3017264075c06aeb41cf7e1ba3e85b74dff8d96df0712df2502f2542e07`. The release tag points to the exact pinned source commit; the moving `bsdata-latest` alias is not used. Catalogue data is fetched at runtime rather than bundled into the application.

Catalogue availability is not the same as completed faction support. Each ALN unit, model composition, French/English name difference, weapon profile, equipment option, enhancement, and quantity constraint must resolve safely. Unknown or ambiguous selections continue to block export instead of receiving invented catalogue IDs. The complete 37-root inventory and faction completion criteria are tracked in [docs/faction-coverage-matrix.md](docs/faction-coverage-matrix.md). The pinned catalogue source, XML/JSON equivalence, licensing and BattleScribe/NewRecruit format constraints are documented in [docs/data-source.md](docs/data-source.md). A full source-link integrity audit is available as `npm run audit:factions` and runs automatically in GitHub Actions when catalogue, resolver, parser, audit-script, or test files change. This structural audit runs during development; it is separate from the final YellowScribe/Tabletop Simulator acceptance campaign.

All manual acceptance checks in YellowScribe and Tabletop Simulator are intentionally deferred until the full faction-coverage phase is complete. This is an independent community tool and is not an official ALN, Games Workshop, or YellowScribe product.

## Death Guard prototype (not deployed)

An isolated XML serializer now handles catalogue-resolved model selections and keeps each model's selected wargear nested beneath that model. The resolver also retains profiles attached to wargear options. Regression coverage currently exercises a Plague Champion's nested pistol choice and a separate Plague Marine specialist's blight-launcher selection.

This is an engineering prototype only. It is not connected to the public ALN conversion path, does not yet include a complete verified Death Guard catalogue, and has not been tested in YellowScribe or Tabletop Simulator. The live Render service remains on the previously validated release.

## Experimental ALN structural extraction (not deployed)

An isolated parser, `extractAlnListJson`, now reads the ALN unit-card structure instead of treating the page as one flat text stream. It preserves mixed model counts such as `10 + 1`, separate model characteristic rows, weapon profiles, unit equipment, and add-on platform equipment. A focused regression fixture covers Guardian Defenders with a Heavy Weapon Platform and a multi-model Wraithguard unit.

The legacy `/api/preview` endpoint still uses the established `parseAlnHtml` parser. The experimental automatic catalogue endpoints prefer `extractAlnListJson` and fall back to a normalized legacy parse when a page uses an older layout. Broad ALN layout coverage remains part of the faction-completion work. When both parsers recognize a list, the structural result is enriched with missing legacy fields; multi-model units without a reliable per-model breakdown are blocked rather than flattened into a guessed composition. ALN enhancements absent from the BattleScribe catalogue are preserved as labelled unit-note profiles in the ROSZ instead of blocking model import or receiving fabricated catalogue IDs; these notes do not apply game effects.

The catalogue resolver also accepts optional catalogue collections to recover profiles attached to linked wargear targets, including equipment chosen on individual models. This is a reusable serialization capability; it does not supply or redistribute faction rules data.

### Additional ALN layouts covered by the experimental parser

Public ALN examples from Aeldari, Drukhari, T'au Empire, Tyranids and Adeptus Astartes lists show meaningful variations that are represented in regression tests, including current-shaped Corsair/Felarch cards, attached Prince Yriel, T'au Broadside Shas’ui/Shas’vre labels, and typographic apostrophes:

- model add-ons may be labelled with or without a leading `+`;
- attached leaders may be headed `Meneur : Name` and must resolve by the underlying unit name while retaining the leader marker;
- `Optimisations` may follow the faction keywords and must not be merged into the faction name;
- weapon tables may contain non-numeric hit labels such as `N/A`, mixed dice expressions, or separate melee rows.

The experimental extractor now retains the original heading, normalized leader name/role, model-specific equipment and enhancement text. These are parser findings only; the public export path remains unchanged until actual roster conversion tests prove that the parsed fields map correctly to catalogue selections.

### Death Guard ALN patterns validated in the parser fixture

A public Death Guard example also shows:
- `[Seigneur de Guerre]` as a prefix on the warlord's unit heading;
- `[2X]` as a two-copy unit marker;
- `Meneur : Name` for an attached leader;
- Champion equipment under `.figs` without a leading plus sign;
- an `Optimisations` field following the faction-keyword field.

These cases now have regression coverage. They improve data extraction only: they do not imply that the Death Guard catalogue is complete or that Death Guard exports are ready for YellowScribe/TTS validation.

## Generic catalogue pack import and export prototype

A catalogue-independent pipeline is now available as isolated modules:

- `catalogue-xml.js` imports a BattleScribe faction `.cat`, its library `.cat` file(s), and the matching game-system `.gst`. It retains catalogue entry links, nested model and wargear groups, profile values, profile/characteristic IDs, force entries, points cost types and category links.
- `catalogue-resolver.js` builds NewRecruit-style composite paths, resolves nested model groups and linked equipment profiles, uses exact Unit stat profiles to bridge translated ALN unit/model names, accepts an exact normalized model name only when a catalogue model has no direct Unit profile or ALN omits its statline, uses complete weapon-profile matches when names cannot identify a model, and refuses contradictory or ambiguous assignments. Explicit aliases remain available for names or compositions that cannot be identified uniquely.
- `catalogue-roster-xml.js` builds a generic 11th-edition ROS roster from resolved catalogue selections and packages it as a compressed `.rosz` archive.
- `death-guard-xml.js` serializes model-owned wargear options with their exact selected quantities, preserving the distinction between an individual model and its parent squad.

The generic test fixture covers a two-model-type Death Guard roster, a counted melee weapon selection, a named character marked as Warlord, game-system force/cost identifiers and a zipped ROSZ archive. Each ALN conversion now builds one indexed lookup over the selected root catalogue and all linked dependencies, then reuses that index for unit, model, and nested wargear resolution while preserving the previous duplicate-ID precedence. The prototype excludes source ability descriptions from imported catalogues. ALN ability names are represented with an explicit “description not supplied” placeholder rather than copied or invented rules text.

The automatic catalogue loader now feeds this generic pipeline from the pinned 11th-edition 40kdc-data archive. A user-supplied ZIP can still override the automatic source. French/English aliases and model-composition assignments remain explicit where catalogue names differ; equipment that could belong to more than one model type is never guessed.

### Real ALN layout regression and model composition

The parser fixtures now include a Death Guard card layout using `div.nom` and nested `.escouade` headings, and a model-specific `.figs` block placed beside (rather than inside) `.options`. The extractor accepts inline label markup such as `<i>Equipement</i>` even when adjacent tags have no separating whitespace.

When ALN names a Champion in a `.figs` block but supplies one shared unit stat row, the experimental parser creates a separate one-model composition entry for that named Champion and leaves the remaining count on the ordinary squad row. The resolver then keeps the Champion's equipment on that model and uses explicit equipment quantities to narrow the allocation of squad-level wargear. If the quantity does not uniquely identify a catalogue model group, the loadout remains blocked.

These are structural parsing and resolver tests, not proof that every Death Guard composition can already be exported. Multi-type squads still require an authorized catalogue pack and a complete set of validated aliases/assignments.

### Dependency audit

The CI pipeline runs the test suite and reports `npm audit` findings on each push and pull request. The latest verified test run on the development branch passes **123/123 tests**. `npm audit` still reports **5 high-severity advisories** in Cheerio's transitive HTML-parsing stack (`domutils`, `cheerio-select`, `css-select`, and `htmlparser2`). The patched `domutils` 4.1.x line is not currently compatible with the project's pinned Cheerio selector tree without regressions, so the attempted override was reverted. As an interim mitigation, `aln-html-safety.js` rejects ALN responses containing more than 10,000 elements or more than 128 levels of nesting before Cheerio traverses the document. This reduces exposure to pathological wide/deep markup but does **not** close the dependency advisories; a compatible dependency-tree upgrade remains open. The project engine range is bounded to Node.js `>=20.19.0 <25.0.0`; Render's current service remains on its previously deployed release.

### Explicit model-composition aliases

For mixed squads where ALN describes one generic model row but lists special weapons with per-model quantities, `resolveAlnModelLoadout` accepts an explicit `modelCompositionAliases` map. Each entry names both the generic ALN source row and the exact catalogue model type that the counted equipment represents. The resolver subtracts that count from the generic row, creates the corresponding specialist model group, and assigns the weapon to that group. It rejects missing aliases, unknown catalogue models and over-allocation rather than guessing.

This supports compositions such as a Plague Marine squad split into a Champion, standard Marines and specialist weapon models, provided the mapping is explicitly configured and the imported catalogue exposes the corresponding model entries.

### ALN equipment profile matching across languages

The resolver can now use the ALN weapon profile (range, attacks, hit value, strength, AP and damage) to identify an English catalogue wargear option when the ALN equipment label differs. This is an exact characteristic match, not fuzzy text matching. When several catalogue options have identical profiles, the resolver reports ambiguity and refuses to choose. Explicit equipment-to-profile aliases are supported for cases where an ALN equipment line uses a singular/plural or descriptive label that differs from its weapon-table heading. Each alias can point to one weapon profile or an array of profiles, which is useful when one item (such as a guardian spear) has separate ranged and melee rows in ALN.

### Composite wargear options and mixed model equipment

The resolver now retains quantity constraints attached to nested catalogue entry links. When several composite options contain the same linked equipment, aggregated ALN quantities can distinguish the correct parent option (for example, one versus two Plaguespurt gauntlets) and associate its companion weapon with the same parent selection. Equipment links belonging to one composite option are counted as one choice for mutually exclusive wargear groups. Mixed choices for the same model type can still be split into separate model selections when their quantities account for the full model group.
Required catalogue groups with a declared `defaultSelectionEntryId` now receive that default when ALN leaves the group unspecified (for example, a Champion's default `None` wargear choice). An explicit ALN selection always takes precedence over the default. For single-model unit entries, all unit-level ALN equipment rows are now matched together. This allows multiple ALN labels and quantities to identify one mutually exclusive composite catalogue bundle, such as two Combi-bolters plus a Havoc launcher on a Chaos Rhino. The bundle matcher intersects parent choices using every requested child's linked min/max constraints instead of resolving each equipment row independently. When an ALN model breakdown uses an unambiguous plural form but the catalogue defines one singular model entry (for example `Myphitic Blight-Haulers` versus `Myphitic Blight-hauler`), the resolver now tries a conservative singular form only after exact matching fails. It accepts the fallback only when exactly one catalogue model matches; ambiguous matches remain blocked. The four linked options of the Myphitic Blight-hauler collective Wargear 1 selection are covered by a regression test. Blightlord Terminators are now also covered with their real mixed composition: one Champion with separate Bubotic blade / Combi-bolter groups, plus two standard Terminators whose single Wargear 3 choice links both items. The test uses the exact ALN labels `Plague combi-bolter` and `Bubotique blade` through explicit aliases and checks that the two equipment lines allocate to the two standard models. For mixed model groups, squad-wide weapon quantities are now allocated by model type before equipment resolution. Candidate selections that are ambiguous individually can be resolved together using the full set of companion wargear rows; linked min/max constraints use per-model quantities, while the resulting ROSZ counts preserve the squad-wide equipment totals. This allows two ordinary Blightlord Terminators to receive the composite Bubotic blade + Combi-bolter choice even when the Champion's separately selected wargear has the same names. The same allocation logic preserves mixed Plague Marine loadouts and explicit unitEquipmentAssignments.

Regression fixtures separately cover the Deathshroud Champion's two-gauntlet loadout, the regular Deathshroud Terminator's standard linked weapons, and the French ALN card structure with a named Champion plus two ordinary Terminators. A further end-to-end vehicle fixture uses the public ALN Death Guard card for a Foetid Bloat-Drone with Heavy Blight Launcher, resolves its French equipment labels to the catalogue's Heavy blight launcher and Plague probe, and writes both weapon profiles plus the Vehicle category into a ROSZ archive. Another end-to-end fixture covers a Plagueburst Crawler using the three separate wargear groups, the Armoured tracks + Plagueburst mortar composite choice, the quantity-constrained 2x Entropy cannon option, and the Heavy slugger; it checks all four weapon profiles, vehicle characteristics, category and points in the generated ROSZ. A ten-model Poxwalker fixture also checks the unit/model group boundary, the ten-count Improvised weapon allocation, infantry category and one weapon per model in the generated roster. These are automated fixture tests; they do not replace the required YellowScribe and Tabletop Simulator checks on the live catalogue data.


## Final manual validation (deferred)

Manual YellowScribe and Tabletop Simulator acceptance testing is postponed until every faction has been integrated. At that final stage, ALN entries will be grouped in batches of five so each conversion can validate several units together. The early Death Guard pilot results and the planned batch format are retained in [docs/manual-validation-batches.md](docs/manual-validation-batches.md), but no new faction acceptance campaign is required during catalogue development.

## Experimental universal catalogue API (not deployed)

The experimental API supports both automatic faction catalogue loading and a user-supplied ZIP containing one 11th-edition faction `.cat` file, its optional library `.cat` files, and the matching `.gst` game-system file. Archives are inspected in memory and are never extracted to the server filesystem. Manual uploads reject multiple root catalogues; the pinned automatic source can select one root while retaining other faction catalogues as linked dependencies.

The experimental endpoints are:

- `GET /api/catalogue/factions`: lists the faction catalogue roots available from the pinned community source.
- `POST /api/catalogue/auto-preview`: accepts JSON `{ "url": "<public-ALN-list-URL>", "config": {} }`, detects the faction, downloads its catalogue source once per server process, and returns a per-unit resolution report.
- `POST /api/catalogue/auto-convert`: accepts the same JSON body and creates a ROSZ only when every unit, model and equipment assignment resolves safely.
- `POST /api/catalogue/inspect`: upload the ZIP as the raw request body with `Content-Type: application/zip`. Returns the catalogue name/revision, game-system metadata, available unit names, force entries and cost types.
- `POST /api/catalogue/preview?url=<public-ALN-list-URL>`: upload the same ZIP and receive a per-unit resolution report. This uses the structural ALN parser, not the legacy production parser.
- `POST /api/catalogue/convert?url=<public-ALN-list-URL>`: upload the ZIP to generate a ROSZ only when every unit, model and equipment assignment resolves safely.

Optional mapping rules are supplied in the `X-ArmyBridge-Config` request header as URI-encoded JSON (prefix the value with `uri:` and apply `encodeURIComponent(JSON.stringify(config))`); plain ASCII JSON is also accepted. Alias keys for units, models, equipment, equipment profiles, enhancements and model-composition rules are matched exactly first, then with accent-, case-, apostrophe- and punctuation-insensitive normalization. If two differently written alias keys normalize to the same ALN label but point to different catalogue entries, the resolver rejects that lookup as ambiguous instead of choosing one arbitrarily. Supported fields are `faction` (an explicit override when ALN faction keywords are ambiguous), `unitAliases`, `modelAliases`, `equipmentAliases`, `equipmentProfileAliases`, `enhancementAliases`, `forceEntryName`, `forceName`, `costTypeName`, and a `units` object keyed by the ALN unit name. Each per-unit object may contain `modelAliases`, `equipmentAliases`, `equipmentProfileAliases`, `enhancementAliases`, `unitEquipmentAssignments`, and `modelCompositionAliases`. Enhancements are now matched against the actual catalogue options available to the models in that unit; the export remains blocked if no unique model/option match exists. For example:

```json
{
  "unitAliases": {
    "Nom ALN": "Catalogue Unit Name"
  },
  "units": {
    "Plague Marines": {
      "modelCompositionAliases": {
        "Fusil à plasma": {
          "sourceModelName": "Plague Marine",
          "modelName": "Plague Marine with Plasma Gun"
        }
      }
    }
  },
  "forceEntryName": "Matched Play",
  "costTypeName": "pts"
}
```

The web interface now exposes a separate universal catalogue panel. It can inspect the ZIP, preview each ALN-to-catalogue unit/model/equipment match, and enable ROSZ download only when the complete roster resolves safely. The mapping JSON is entered in the optional interface field. The generic pipeline resolves enhancements against the selected character's catalogue options and deliberately blocks any unmatched or ambiguous equipment or enhancement. This is an experimental route on the development branch; the public ALN conversion path and live Render deployment remain unchanged. The uploaded catalogue pack is used only for that request and is not stored by ArmyBridge.


### Run the experimental interface locally

The experimental branch is not deployed to the public Render service. To test it without changing the live application:

1. Download the [experimental branch ZIP](https://github.com/sanpoku/aln-yellowscribe-converter/archive/refs/heads/feat/universal-catalogue-upload.zip) and extract it.
2. Install Node.js `>=20.19.0` and `<25.0.0` if it is not already available.
3. Open a terminal in the extracted project folder and run:

   ```bash
   npm install
   npm start
   ```

4. Open `http://localhost:3000` in a browser.
5. Paste a public ALN 40K list URL, select the catalogue ZIP in the **Mode universel · bêta** panel, then click **Inspecter le catalogue** and **Associer à ma liste ALN**.
6. During faction development, use the preview report and automated regression suite to review technical matches. Do not treat a successful preview or ROSZ generation as proof of final YellowScribe/Tabletop Simulator compatibility; manual acceptance is deferred until every faction has reached technical completion.

The catalogue ZIP should contain exactly one root faction `.cat` file, any required library `.cat` files, and the matching 11th-edition `.gst` file. Do not merge the experimental branch or deploy it to the public service merely to perform this test.
