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

The catalogue-driven exporter builds model and equipment selections from BattleScribe faction catalogue definitions rather than assuming every roster is a single flat unit selection. The existing hand-authored regression fixtures currently demonstrate two representative mapping families:

- Dark Angels, with selected units, squad model groups and nested weapon upgrades.
- Aeldari, including Avatar of Khaine, Kharseth, Autarch, Guardian Defenders with Heavy Weapon Platform, Storm Guardians with Serpent's Scale Platform, Wraithguard and Starfangs.

These fixtures are examples of specific compositions already represented in code, not a claim that the two factions or their listed units are the complete supported scope. The automatic catalogue pipeline is being generalized across all 36 standalone roots; every faction remains marked In progress until its ALN names, model composition, equipment, quantities and enhancements have complete mapping coverage and regression cases.

## Faction catalogue coverage

The experimental automatic source registry indexes 37 Warhammer 40,000 11th-edition catalogue files from the community-maintained [40kdc-data](https://github.com/wn-mitch/40kdc-data) project. Thirty-six entries are standalone faction/force roots; the Unaligned Forces entry is a library-only catalogue used to identify the ALN mixed-list category, not a force root. ArmyBridge downloads the pinned BattleScribe archive on demand, verifies its SHA-256 digest, routes each ALN unit to its own faction catalogue using unit faction keywords and a safe roster-level fallback, and preserves each faction as a separate force in one ROSZ roster. This is necessary for mixed/Unaligned ALN lists and for chapter catalogues that refer to entries in the shared Space Marines catalogue. The shared pack is parsed once per server process; chapter catalogues retain their own root and import the common Space Marines root through BattleScribe's `importRootEntries` links, preserving valid roster paths. When ALN flattens adjacent inline faction labels into one keyword value, the resolver retains every complete Space Marine chapter candidate in that value: a single chapter still resolves normally, while multiple chapters remain ambiguous and cannot fall back to the generic Space Marines root. Generic Astartes units in a multi-chapter roster are resolved only by a unique complete catalogue signature; incomplete scans continue to block export.

The source data is licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution: Alpaca Software and 40kdc community contributors. The loader is pinned to release `bsdata-v1.6.2` (source commit `3020ada1eab676da822502293880cc0828835bc8`) and verifies archive SHA-256 `2660e3017264075c06aeb41cf7e1ba3e85b74dff8d96df0712df2502f2542e07`. The release tag points to the exact pinned source commit; the moving `bsdata-latest` alias is not used. Catalogue data is fetched at runtime rather than bundled into the application.

Catalogue availability is not the same as completed faction support. Each ALN unit, model composition, French/English name difference, weapon profile, equipment option, enhancement, and quantity constraint must resolve safely. Unknown or ambiguous selections continue to block export instead of receiving invented catalogue IDs. Advanced resolver settings may be supplied globally or scoped by stable catalogue ID under `factions`. In a mixed list, faction-specific `unitAliases`, `modelAliases`, `equipmentAliases`, `equipmentProfileAliases`, `unitEquipmentAssignments`, `modelCompositionAliases`, and per-unit `units` settings override the shared defaults only for that faction, including when a key differs only by capitalization, accents, or punctuation. Conflicting duplicates inside one configuration scope remain errors. This prevents identical ALN names from sharing the wrong translation or equipment allocation across different armies. The complete 37-root inventory and faction completion criteria are tracked in [docs/faction-coverage-matrix.md](docs/faction-coverage-matrix.md). The current Death Guard ALN source list has a separate candidate mapping sheet in [docs/death-guard-aln-mapping-candidates.md](docs/death-guard-aln-mapping-candidates.md); it records unit/model/equipment targets and quantity caveats without treating them as completed coverage. Drukhari has a separate source-backed candidate sheet in [docs/drukhari-aln-mapping-candidates.md](docs/drukhari-aln-mapping-candidates.md); source-backed regressions now exercise the Helliarch and Reaver leader splits, the ambiguous Hellion/Stunclaw composite, Kabalite Sybarite weapon-profile refusal, and the ten-model Wracks conditional wargear limits. The pinned catalogue raises the Hexrifle, Liquifier gun and Ossefactor unit caps to two when a Wracks unit contains at least ten models, so the ten-model ALN case now resolves while smaller-unit limits remain enforced. The Wych equipment case stays blocked where ALN's nine pistol / six blade / three Gladiatorial totals conflict with mutually exclusive catalogue bundles; Reaver special-weapon ownership stays blocked where ALN does not identify the bearer; and an Incubi unit requesting two Shrine Tokens is blocked by the catalogue's Wargear 3 maximum of one. These cases are executed in the full test suite and intentionally preserve fail-closed behavior; additional raw source HTML coverage and manual YellowScribe/Tabletop Simulator acceptance remain open. A targeted XML audit of the Death Guard root records 36 Death Guard/Nurgle entries, their 41 model types, 66 selection groups and 953 structural constraints in [docs/death-guard-catalogue-audit.md](docs/death-guard-catalogue-audit.md); this is catalogue structure evidence, not completed ALN mapping. A catalogue-side mapping inventory can be generated with npm run inventory:factions; the report follows chapter imports and lists model compositions, equipment groups, option paths, and catalogue constraints. Its scope and limitations are documented in [docs/faction-mapping-inventory.md](docs/faction-mapping-inventory.md). The pinned catalogue source, XML/JSON equivalence, licensing and BattleScribe/NewRecruit format constraints are documented in [docs/data-source.md](docs/data-source.md). A full source-link integrity audit is available as `npm run audit:factions`. The current branch's automated regression suite is executed through GitHub Actions; the faction-wide source-link audit and manual YellowScribe/Tabletop Simulator acceptance campaign remain deferred until each faction's mapping coverage is complete.

All manual acceptance checks in YellowScribe and Tabletop Simulator are intentionally deferred until the full faction-coverage phase is complete. This is an independent community tool and is not an official ALN, Games Workshop, or YellowScribe product.

The development branch also carries source-backed ALN regression inputs for Adeptus Custodes, Aeldari, Necrons and additional Death Guard rosters. Five Custodes lists cover 46 roster records across 20 unit types, including a 970-point legacy layout whose five multi-model squads remain blocked because per-model composition is not provided; the Aeldari list covers 17 records; the Necron fixtures cover an 18-record structural list and a 500-point legacy list; and two additional Death Guard lists cover 34 entries. These are paired with pinned 11th-edition catalogue snapshots where needed, plus source URLs and catalogue attribution notes in `tests/fixtures/ALN-SOURCES.md` and the faction fixture directories.

The corresponding source-backed parser and catalogue integration tests are maintained on this branch. The Necron 1,995-point roster resolves 17/18 selections against the pinned catalogue, including Plasmacyte bearer splits; the legacy 500-point roster resolves 3/5, keeping Immortals and Lychguard blocked where per-model composition is missing. The Tetrarch's mutually exclusive wargear combination remains blocked. See [the Necron ALN mapping report](docs/necrons-aln-mapping-candidates.md). The full branch suite now executes **228 tests across 20 test files**, and the latest GitHub Actions run reports **228 passed, 0 failed** after `npm test` and the syntax checks. Focused verification is also green: catalogue pipeline **47/47**, ALN converter **58/58**, Custodes parser/integration plus shared resolver regressions **8/8**, chapter routing **50/50**, and catalogue archive **8/8**. The Custodes cases include mixed Allarus wargear allocation across two standard models and one Vexilla bearer, non-limiting negative selection sentinels, and ALN dash versus catalogue N/A hit-value equivalence. Archived ALN snapshots are deliberately not treated as current 11th-edition loadouts when their weapon profiles conflict with the pinned catalogue: the 2,000-point fixture retains only its profile-consistent Venatari records, the 3,000-point fixture permits 11 of 12 records, and the 10-record reference list permits 9 of 10 because Trajann's older weapon profiles do not match. Oversized Guard and Allarus squads are also blocked by catalogue limits. Death Guard, Aeldari, Drukhari and Necron source-backed integration cases now pass while explicitly preserving unresolved or ambiguous selections rather than inventing catalogue paths. The current Aeldari roster integration resolves 13/17 source selections and documents four intentionally blocked cases in `docs/aeldari-aln-mapping-candidates.md`; Guardian Defender close-combat weapons are explicitly assigned to the ten infantry models rather than the separate platform. These are test results for the current fixtures and resolver paths, not a claim of completed faction support. The full test run is [GitHub Actions #51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931) on commit `67d7f224ba165431c0d1d64873ed97849d29e01a`; focused runs are [catalogue pipeline #51584310824](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51584310824), [ALN converter #51591889505](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51591889505), and [Custodes #51584310823](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51584310823). Expected unresolved selections remain intentional safeguards, not failures to be hidden. All faction rows remain In progress until the final automated faction-wide coverage audit and manual acceptance campaign.

## Death Guard prototype (not deployed)

An isolated XML serializer now handles catalogue-resolved model selections and keeps each model's selected wargear nested beneath that model. The resolver also retains profiles attached to wargear options. Regression coverage currently exercises a Plague Champion's nested pistol choice and a separate Plague Marine specialist's blight-launcher selection.

This standalone serializer remains an isolated engineering prototype and is not the active path used by the generic multi-faction catalogue pipeline. Death Guard units can now enter that shared pipeline through the automatic faction router, but the faction's ALN names, mixed model compositions, equipment options and quantity constraints are not yet declared complete. No YellowScribe or Tabletop Simulator acceptance has been performed. The live Render service remains on the previously validated release.

## Experimental ALN structural extraction (not deployed)

An isolated parser, `extractAlnListJson`, now reads the ALN unit-card structure instead of treating the page as one flat text stream. It preserves mixed model counts such as `10 + 1`, separate model characteristic rows, weapon profiles, unit equipment, and add-on platform equipment. A focused regression fixture covers Guardian Defenders with a Heavy Weapon Platform and a multi-model Wraithguard unit.

The legacy `/api/preview` endpoint still uses the established `parseAlnHtml` parser. The experimental automatic catalogue endpoints prefer `extractAlnListJson` and fall back to a normalized legacy parse when a page uses an older layout. Broad ALN layout coverage remains part of the faction-completion work. When both parsers recognize a list, the structural result is enriched with missing legacy fields, including role and Warlord metadata; multi-model units without a reliable per-model breakdown are blocked rather than flattened into a guessed composition. ALN enhancements absent from the BattleScribe catalogue are preserved as labelled unit-note profiles in the ROSZ instead of blocking model import or receiving fabricated catalogue IDs; these notes do not apply game effects.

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
- `catalogue-resolver.js` builds NewRecruit-style composite paths, resolves nested/shared linked model groups, direct model entry links with their link-level constraints, and linked equipment profiles, uses exact Unit stat profiles to bridge translated ALN unit/model names, accepts an exact normalized model name only when a catalogue model has no direct Unit profile or ALN omits its statline, uses complete weapon-profile matches when names cannot identify a model, and refuses contradictory or ambiguous assignments. Separate ALN rows that collapse to one catalogue model must agree on overlapping statline characteristics, and variable linked equipment quantities are never converted using a guessed parent amount. Explicit aliases remain available for names or compositions that cannot be identified uniquely.
- `catalogue-roster-xml.js` builds a generic 11th-edition ROS roster from resolved catalogue selections and packages it as a compressed `.rosz` archive.
- `death-guard-xml.js` serializes model-owned wargear options with their exact selected quantities, preserving the distinction between an individual model and its parent squad.

The generic test fixture covers a two-model-type Death Guard roster, a counted melee weapon selection, a named character marked as Warlord, game-system force/cost identifiers and a zipped ROSZ archive. Each ALN conversion now builds one indexed lookup over the selected root catalogue and all linked dependencies, then reuses that index for unit, model, and nested wargear resolution while preserving the previous duplicate-ID precedence. The prototype excludes source ability descriptions from imported catalogues. ALN ability names are represented with an explicit “description not supplied” placeholder rather than copied or invented rules text.

The automatic catalogue loader now feeds this generic pipeline from the pinned 11th-edition 40kdc-data archive. A user-supplied ZIP can still override the automatic source. French/English aliases and model-composition assignments remain explicit where catalogue names differ; equipment that could belong to more than one model type is never guessed.

### Real ALN layout regression and model composition

The parser fixtures now include a Death Guard card layout using `div.nom` and nested `.escouade` headings, and a model-specific `.figs` block placed beside (rather than inside) `.options`. The extractor accepts inline label markup such as `<i>Equipement</i>` even when adjacent tags have no separating whitespace.

When ALN names a Champion in a `.figs` block but supplies one shared unit stat row, the experimental parser creates a separate one-model composition entry for that named Champion and leaves the remaining count on the ordinary squad row. The resolver then keeps the Champion's equipment on that model and uses explicit equipment quantities to narrow the allocation of squad-level wargear. If the quantity does not uniquely identify a catalogue model group, the loadout remains blocked.

These are structural parsing and resolver tests, not proof that every Death Guard composition can already be exported. Multi-type squads still require an authorized catalogue pack and a complete set of validated aliases/assignments.

### Dependency audit

The repository currently has three relevant validation paths: the Converter tests workflow runs on pushes to `main` and pull requests; the Full branch test suite runs `npm test` on pushes to `feat/all-factions-resolution-v2` and on pull requests into `main`; and the Faction catalogue audit workflow runs for pull requests touching its configured source paths or through manual dispatch. The latest full branch run, [#51597518931](https://github.com/sanpoku/aln-yellowscribe-converter/actions/runs/51597518931), reports **228 tests passed, 0 failed**. This continuous regression suite is distinct from the final faction-wide coverage audit and the manual YellowScribe / Tabletop Simulator acceptance campaign, which remain open until all faction mappings are technically complete. An earlier npm audit snapshot reported five high-severity advisories in Cheerio's transitive HTML-parsing stack (domutils, cheerio-select, css-select, and htmlparser2); that historical snapshot is not a current audit result. A previous domutils 4.1.x override attempt was reverted after selector regressions. The ALN HTML safety limits reject responses containing more than 10,000 elements or more than 128 levels of nesting, but this is only an interim mitigation and does not close the dependency advisories. A compatible dependency-tree upgrade and a fresh dependency audit remain open. The project engine range is bounded to Node.js >=20.19.0 <25.0.0; Render's current service remains on its previously deployed release.

### Explicit model-composition aliases

For mixed squads where ALN describes one generic model row but lists special weapons with per-model quantities, `resolveAlnModelLoadout` accepts an explicit `modelCompositionAliases` map. Each entry names both the ALN source row and the exact catalogue model type that the counted equipment represents. By default, the resolver subtracts that count from the source row, creates the specialist model group, and assigns the weapon to it. An explicit `additional: true` flag instead adds the specialist model without reducing the generic row, and `skipEquipment: true` marks the ALN line as a composition indicator that must not be resolved again as wargear. Additional model counts are included in the resolved roster total. Missing aliases, unknown catalogue models and over-allocation are rejected rather than guessed.

This supports compositions such as a Plague Marine squad split into a Champion, standard Marines and specialist weapon models, provided the mapping is explicitly configured and the imported catalogue exposes the corresponding model entries.

### ALN equipment profile matching across languages

The resolver can now use the ALN weapon profile (range, attacks, hit value, strength, AP and damage) to identify an English catalogue wargear option when the ALN equipment label differs. This is an exact characteristic match, not fuzzy text matching. When several catalogue options have identical profiles, the resolver reports ambiguity and refuses to choose. Explicit equipment-to-profile aliases are supported for cases where an ALN equipment line uses a singular/plural or descriptive label that differs from its weapon-table heading. Configured profiles are checked even when an equipment-name alias already identifies one catalogue option; contradictory, missing or ambiguous profile evidence is blocked rather than accepted on the name alone, including when a raw ALN row repeats the equipment label.

### Composite wargear options and mixed model equipment

The resolver now retains quantity constraints attached to nested catalogue entry links, follows shared selectionEntryGroup links on both unit and model entries (including shared enhancement groups), and resolves unit-level upgrade groups separately from child-model wargear; selected unit options are serialized on the unit selection rather than being lost or attached to an arbitrary model. Linked group and child option IDs preserve the entry-link path, and recursive group references are guarded against cycles. When several composite options contain the same linked equipment, aggregated ALN quantities can distinguish the correct parent option (for example, one versus two Plaguespurt gauntlets) and associate its companion weapon with the same parent selection. Equipment links belonging to one composite option are counted as one choice for mutually exclusive wargear groups. Mixed choices for the same model type can still be split into separate model selections when their quantities account for the full model group.
Required catalogue groups with a declared `defaultSelectionEntryId` now receive that default when ALN leaves the group unspecified (for example, a Champion's default `None` wargear choice), and also fill the remaining models when ALN specifies a special option for only part of a squad. A uniquely resolved ALN enhancement replaces an automatically inserted default in the same selection group instead of being counted as a second choice. If a required group has no default and the selected options do not account for every model, the loadout is blocked instead of exporting a partial assignment. An explicit ALN selection always takes precedence over the default. Empty unit-level selection groups are retained when they declare a required selection or a default, so broken catalogue contracts cannot disappear before validation. For single-model unit entries, all unit-level ALN equipment rows are now matched together. This allows multiple ALN labels and quantities to identify one mutually exclusive composite catalogue bundle, such as two Combi-bolters plus a Havoc launcher on a Chaos Rhino. The bundle matcher intersects parent choices using every requested child's linked min/max constraints instead of resolving each equipment row independently. When a selected parent contains additional sibling links with explicit exact positive min/max constraints, those required children are inferred at the same parent quantity; optional or variable links remain unselected. When an ALN model breakdown uses an unambiguous plural form but the catalogue defines one singular model entry (for example `Myphitic Blight-Haulers` versus `Myphitic Blight-hauler`), the resolver now tries a conservative singular form only after exact matching fails. It accepts the fallback only when exactly one catalogue model matches; ambiguous matches remain blocked. The four linked options of the Myphitic Blight-hauler collective Wargear 1 selection are covered by a regression test. Blightlord Terminators are now also covered with their real mixed composition: one Champion with separate Bubotic blade / Combi-bolter groups, plus two standard Terminators whose single Wargear 3 choice links both items. The test uses the exact ALN labels `Plague combi-bolter` and `Bubotique blade` through explicit aliases and checks that the two equipment lines allocate to the two standard models. For mixed model groups, squad-wide weapon quantities are now allocated by model type before equipment resolution. When ALN supplies only one aggregate model row, the resolver may infer a split across model types in one catalogue group only when the group's and each model's min/max constraints yield exactly one integer composition; multiple or impossible compositions remain unresolved. This check takes precedence over weak plural-to-singular model-name fallback, but never overrides an exact ALN model label. A squad-level quantity that merely equals one candidate model type's headcount is not treated as proof of ownership when other model types expose the same option; such cases require an explicit unitEquipmentAssignments mapping unless the total covers every eligible model. Named ALN model-equipment blocks keep their squad-wide export totals separate from per-model constraint quantities; consistent repeated blocks do not inflate each model's limits, while inconsistent per-model quantities fail closed. Catalogue model-level category links are serialized on the corresponding child model selection, separately from the parent unit's categories, so roles such as Character, Leader, Vehicle and Walker are not discarded. Constraints attached directly to a model or unit entry are checked against the aggregate quantity selected through that exact composite entry path, including split loadout variants. Unit-scoped selection limits are aggregated across model types using their shared catalogue targets, and also apply to constraints attached directly to a model/unit entry. A one-per-unit option cannot be selected once on a Champion and again on a regular model. Constraints on the root unit entry and its directly linked unit upgrades are checked through the same unit-scope validation path. Candidate selections that are ambiguous individually can be resolved together using the full set of companion wargear rows; linked min/max constraints use separate per-model counts, while the resulting ROSZ counts preserve the squad-wide equipment totals; the same distinction now applies when validating repeated options inside a single catalogue wargear group. Composite parent bundles are counted once per parent choice, and selected child quantities must agree on the implied parent-selection count or the loadout is blocked. Variable or contradictory linked min/max quantities are not converted using a guessed default amount; they remain unresolved. This allows two ordinary Blightlord Terminators to receive the composite Bubotic blade + Combi-bolter choice even when the Champion's separately selected wargear has the same names. The same allocation logic preserves mixed Plague Marine loadouts and explicit unitEquipmentAssignments.

Regression fixtures separately cover the Deathshroud Champion's two-gauntlet loadout, the regular Deathshroud Terminator's standard linked weapons, and the French ALN card structure with a named Champion plus two ordinary Terminators. A further end-to-end vehicle fixture uses the public ALN Death Guard card for a Foetid Bloat-Drone with Heavy Blight Launcher, resolves its French equipment labels to the catalogue's Heavy blight launcher and Plague probe, and writes both weapon profiles plus the Vehicle category into a ROSZ archive. Another end-to-end fixture covers a Plagueburst Crawler using the three separate wargear groups, the Armoured tracks + Plagueburst mortar composite choice, the quantity-constrained 2x Entropy cannon option, and the Heavy slugger; it checks all four weapon profiles, vehicle characteristics, category and points in the generated ROSZ. A ten-model Poxwalker fixture also checks the unit/model group boundary, the ten-count Improvised weapon allocation, infantry category and one weapon per model in the generated roster. These are automated fixture tests; they do not replace the required YellowScribe and Tabletop Simulator checks on the live catalogue data.


## Final manual validation (deferred)

Manual YellowScribe and Tabletop Simulator acceptance testing is postponed until every faction has been integrated. At that final stage, ALN entries will be grouped in batches of five so each conversion can validate several units together. The early Death Guard pilot results and the planned batch format are retained in [docs/manual-validation-batches.md](docs/manual-validation-batches.md), but no new faction acceptance campaign is required during catalogue development.

## Experimental universal catalogue API (not deployed)

The experimental API supports both automatic faction catalogue loading and a user-supplied ZIP containing one 11th-edition faction `.cat` file, its optional library `.cat` files, and the matching `.gst` game-system file. Archives are inspected in memory and are never extracted to the server filesystem. Uploads are limited to 25 MB per archive and 250 entries; actual decompressed XML is limited to 20 MB per `.cat`/`.gst` file and 50 MB across the pack. XML entries are read sequentially: DEFLATE data is streamed through Node's native `zlib` inflater in bounded chunks, while STORE entries are consumed as bounded input chunks. Actual decompressed bytes are checked before being retained, so understated ZIP size metadata cannot bypass the limits. Manual uploads reject multiple root catalogues; the pinned automatic source can select one root while retaining other faction catalogues as linked dependencies.

The experimental endpoints are:

- `GET /api/catalogue/factions`: lists the faction catalogue roots available from the pinned community source.
- `POST /api/catalogue/auto-preview`: accepts JSON `{ "url": "<public-ALN-list-URL>", "config": {} }`, resolves each ALN unit to its own faction catalogue, downloads the pinned source once per server process, and returns a per-unit resolution report.
- `POST /api/catalogue/auto-convert`: accepts the same JSON body and creates a ROSZ only when every unit, model and equipment assignment resolves safely.
- `POST /api/catalogue/inspect`: upload the ZIP as the raw request body with `Content-Type: application/zip`. Returns the catalogue name/revision, game-system metadata, available unit names, force entries and cost types.
- `POST /api/catalogue/preview?url=<public-ALN-list-URL>`: upload the same ZIP and receive a per-unit resolution report. This uses the structural ALN parser, not the legacy production parser.
- `POST /api/catalogue/convert?url=<public-ALN-list-URL>`: upload the ZIP to generate a ROSZ only when every unit, model and equipment assignment resolves safely.

Optional mapping rules are supplied in the `X-ArmyBridge-Config` request header as URI-encoded JSON (prefix the value with `uri:` and apply `encodeURIComponent(JSON.stringify(config))`); plain ASCII JSON is also accepted. Supported fields are `faction` (an explicit override that forces one catalogue for the entire list), `factions` (per-catalogue-ID resolver overrides for mixed lists), `unitAliases`, `modelAliases`, `equipmentAliases`, `equipmentProfileAliases`, `enhancementAliases`, `forceEntryName`, `forceName`, `costTypeName`, and a `units` object keyed by the ALN unit name. Each per-unit object may contain `modelAliases`, `equipmentAliases`, `equipmentProfileAliases`, `enhancementAliases`, `unitEquipmentAssignments`, and `modelCompositionAliases`. Enhancements are now matched against the actual catalogue options available on both the unit entry and its child models; unmatched or ambiguous choices remain labelled notes, while a uniquely matched enhancement is added to the correct selection scope and its equipment-group constraints are revalidated before export; model-level enhancements on an aggregated multi-model record remain notes until the physical model owner is identified. For example:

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
  "forceEntryName": "Army Roster",
  "costTypeName": "pts"
}
```

The web interface now exposes a separate universal catalogue panel. It can inspect the ZIP, preview each ALN-to-catalogue unit/model/equipment match, and enable ROSZ download only when the complete roster resolves safely. The mapping JSON is entered in the optional interface field. The generic pipeline resolves enhancements against the selected character's catalogue options and deliberately blocks any unmatched or ambiguous equipment or enhancement. This is an experimental route on the development branch; the public ALN conversion path and live Render deployment remain unchanged. The uploaded catalogue pack is used only for that request and is not stored by ArmyBridge.


### Run the experimental interface locally

The experimental branch is not deployed to the public Render service. To test it without changing the live application:

1. Download the [experimental branch ZIP](https://github.com/sanpoku/aln-yellowscribe-converter/archive/refs/heads/feat/all-factions-resolution-v2.zip) and extract it.
2. Install Node.js `>=20.19.0` and `<25.0.0` if it is not already available.
3. Open a terminal in the extracted project folder and run:

   ```bash
   npm install
   npm start
   ```

4. Open `http://localhost:3000` in a browser.
5. Paste a public ALN 40K list URL, select the catalogue ZIP in the **Mode universel · bêta** panel, then click **Inspecter le catalogue** and **Associer à ma liste ALN**.
6. The code and regression cases are prepared during faction development, but the full automated test suite and all YellowScribe/Tabletop Simulator acceptance checks remain intentionally unrun until the final campaign after every faction is complete. The focused ZIP archive test file is the only targeted suite run during this development task. A successful preview or ROSZ generation does not by itself prove final application compatibility.

The catalogue ZIP should contain exactly one root faction `.cat` file, any required library `.cat` files, and the matching 11th-edition `.gst` file. Do not merge the experimental branch or deploy it to the public service merely to perform this test.
