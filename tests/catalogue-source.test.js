const test = require("node:test");
const assert = require("node:assert/strict");
const {
  resolveFactionCatalogue,
  getSupportedFactions,
  normalizeFactionName,
  createFactionPack
} = require("../catalogue-source");

test("the automatic source registry indexes every 11th-edition catalogue root", () => {
  const factions = getSupportedFactions();
  assert.equal(factions.length, 37);
  assert.equal(new Set(factions.map(item => item.id)).size, 37);
});

test("every registered faction name and ALN alias resolves to its own catalogue root", () => {
  const { FACTION_CATALOGUES } = require("../catalogue-source");
  for (const faction of FACTION_CATALOGUES) {
    for (const alias of [faction.name, ...faction.aliases]) {
      const resolved = resolveFactionCatalogue(alias, []);
      assert.equal(
        resolved.id,
        faction.id,
        `Alias "${alias}" should resolve to ${faction.name}`
      );
      assert.equal(resolved.rootFile, faction.rootFile);
    }
  }
});

test("faction normalization handles accents, apostrophes and punctuation", () => {
  assert.equal(normalizeFactionName("T'au Empire"), "t au empire");
  assert.equal(normalizeFactionName("Sœurs de Bataille"), "soeurs de bataille");
});

test("ALN Asuryani keyword selects the Aeldari catalogue", () => {
  const faction = resolveFactionCatalogue("Asuryani", []);
  assert.equal(faction.id, "aeldari");
  assert.equal(faction.rootFile, "Aeldari - Craftworlds.cat");
});

test("ALN chapter keywords take precedence over the generic Adeptus Astartes keyword", () => {
  const faction = resolveFactionCatalogue("Adeptus Astartes", [{
    factionKeywords: ["Imperium", "Adeptus Astartes", "Dark Angels"]
  }]);
  assert.equal(faction.id, "dark-angels");
});

test("a faction can be inferred from unit faction keywords when the list heading is generic", () => {
  const faction = resolveFactionCatalogue("Chaos", [
    { factionKeywords: ["Chaos", "Death Guard"] },
    { factionKeywords: ["Chaos", "Death Guard"] }
  ]);
  assert.equal(faction.id, "death-guard");
});

test("multiple chapter identities are rejected instead of selecting the first", () => {
  assert.throws(() => resolveFactionCatalogue("Adeptus Astartes", [
    { factionKeywords: ["Adeptus Astartes", "Dark Angels"] },
    { factionKeywords: ["Adeptus Astartes", "Blood Angels"] }
  ]), /Several Space Marine chapter catalogues/);
});

test("unsupported or generic faction labels fail closed when no specific keyword exists", () => {
  assert.throws(() => resolveFactionCatalogue("Imperium", []), /not recognized/);
});


test("roster-wide faction keywords override a single allied-unit faction label", () => {
  const faction = resolveFactionCatalogue("Agents of the Imperium", [
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Agents of the Imperium"] }
  ]);
  assert.equal(faction.id, "astra-militarum");
});


test("an explicit faction override wins when ALN roster keywords are ambiguous", () => {
  const faction = resolveFactionCatalogue("Agents of the Imperium", [
    { factionKeywords: ["Imperium", "Astra Militarum"] },
    { factionKeywords: ["Imperium", "Agents of the Imperium"] }
  ], { force: true });
  assert.equal(faction.id, "agents-of-the-imperium");
});


test("a faction pack reuses the shared Space Marines catalogue as a linked dependency", () => {
  const sourcePack = {
    pack: {
      rootCatalogue: {
        id: "space-marines",
        name: "Space Marines",
        library: false,
        sourceFile: "bsdata/xml/Imperium - Space Marines.cat",
        entryLinks: [{ name: "Intercessor Squad" }]
      },
      catalogues: [
        {
          id: "blood-angels",
          name: "Blood Angels",
          library: false,
          sourceFile: "bsdata/xml/Imperium - Blood Angels.cat",
          entryLinks: [{ name: "Death Company" }]
        },
        {
          id: "shared-library",
          name: "Shared Library",
          library: true,
          sourceFile: "bsdata/xml/Imperium - Space Marines Library.cat",
          entryLinks: []
        }
      ],
      gameSystem: { id: "sys-352e-adc2-7639-d610", sourceFile: "bsdata/xml/Warhammer 40,000.gst" }
    },
    summary: { gameSystem: { id: "sys-352e-adc2-7639-d610" }, sourceFiles: [] }
  };
  const faction = {
    id: "blood-angels",
    name: "Blood Angels",
    rootFile: "Imperium - Blood Angels.cat",
    family: "space-marines"
  };

  const imported = createFactionPack(sourcePack, faction);
  assert.equal(imported.pack.rootCatalogue.id, "blood-angels");
  assert.deepEqual(imported.pack.catalogues.map(item => item.id).sort(), ["shared-library", "space-marines"]);
  assert.equal(imported.summary.libraryCount, 1);
  assert.equal(imported.summary.supplementalCatalogueCount, 1);
  assert.equal(imported.summary.topLevelCatalogueCount, 1);
  assert.deepEqual(imported.pack.topLevelCatalogues.map(item => item.id), ["blood-angels"]);
  assert.deepEqual(imported.summary.unitNames, ["Death Company"]);
  assert.ok(imported.summary.sourceFiles.includes("bsdata/xml/Imperium - Space Marines.cat"));
});

test("a faction pack fails closed when its pinned root file is absent", () => {
  const sourcePack = {
    pack: { rootCatalogue: { id: "space", sourceFile: "Imperium - Space Marines.cat" }, catalogues: [], gameSystem: {} },
    summary: {}
  };
  assert.throws(() => createFactionPack(sourcePack, {
    name: "Missing Faction",
    rootFile: "Missing Faction.cat"
  }), /does not contain/);
});


test("French ALN faction labels map to their 11th-edition catalogue roots", () => {
  assert.equal(resolveFactionCatalogue("Arlequins", []).id, "aeldari");
  assert.equal(resolveFactionCatalogue("Fortifications et Non Alignés", []).id, "unaligned-forces");
  assert.equal(resolveFactionCatalogue("[FW] Titan Legions", []).id, "adeptus-titanicus");
  assert.equal(resolveFactionCatalogue("[FW] Chaos Titan Legions", []).id, "chaos-titanicus");
  assert.equal(resolveFactionCatalogue("Heretic Astartes", []).id, "chaos-space-marines");
});


test("catalogue source pins the release archive to the exact reviewed data revision", () => {
  const { getCatalogueSourceInfo } = require("../catalogue-source");
  const source = require("../catalogue-source");
  const info = getCatalogueSourceInfo();
  assert.equal(info.revision,"3020ada1eab676da822502293880cc0828835bc8");
  assert.equal(source.FACTION_CATALOGUES.length,37);
  assert.equal(
    source.SOURCE.archiveUrl,
    "https://github.com/wn-mitch/40kdc-data/releases/download/bsdata-v1.6.2/wh40k-11e-40kdc-1.6.2-battlescribe.zip"
  );
  assert.equal(source.SOURCE.releaseTag,"bsdata-v1.6.2");
  assert.equal(source.SOURCE.archiveSha256,"2660e3017264075c06aeb41cf7e1ba3e85b74dff8d96df0712df2502f2542e07");
});
