const test = require("node:test");
const assert = require("node:assert/strict");
const {
  FACTION_CATALOGUES,
  resolveFactionCatalogue,
  resolveFactionForUnit,
  getSupportedFactions,
  normalizeFactionName,
  createFactionPack
} = require("../catalogue-source");

test("the automatic source registry indexes every 11th-edition catalogue root", () => {
  const factions = getSupportedFactions();
  assert.equal(factions.length, 37);
  assert.equal(new Set(factions.map(item => item.id)).size, 37);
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


test("combined ALN faction keyword strings resolve from their leading faction alias", () => {
  assert.equal(resolveFactionCatalogue("Asuryani Felarque Neantari", []).id,"aeldari");
  assert.equal(resolveFactionCatalogue("Adeptus Astartes Dark Angels", []).id,"dark-angels");
  assert.equal(resolveFactionCatalogue("Eldars Noirs", []).id,"drukhari");
  assert.equal(resolveFactionCatalogue("Garde de la Mort", []).id,"death-guard");
});


test("unit-level faction routing recognizes current Chaos faction labels", () => {
  assert.equal(
    resolveFactionForUnit({ factionKeywords: ["Legiones Daemonica"] }).faction.id,
    "chaos-daemons"
  );
  assert.equal(
    resolveFactionForUnit({ factionKeywords: ["Hereticus Astartes"] }).faction.id,
    "chaos-space-marines"
  );
});

test("Titanicus Traitoris unit keywords route to the Chaos Titanicus root", () => {
  const routed = resolveFactionForUnit({
    factionKeywords: ["Titanicus Traitoris"]
  });
  assert.equal(routed.faction.id, "chaos-titanicus");
  assert.equal(routed.method, "unit_keyword");
});

test("PLAGUE LEGIONS is an ally keyword, not a standalone army-root alias", () => {
  for (const keyword of ["Legions de la Peste", "Plague Legions"]) {
    const withDeathGuardContext = resolveFactionForUnit(
      { factionKeywords: [keyword] },
      "Death Guard"
    );
    assert.equal(withDeathGuardContext.faction.id, "death-guard");
    assert.equal(withDeathGuardContext.method, "roster_default");

    const withoutArmyContext = resolveFactionForUnit({
      factionKeywords: [keyword]
    });
    assert.equal(withoutArmyContext.faction, null);
    assert.equal(withoutArmyContext.method, "unresolved");

    assert.throws(
      () => resolveFactionCatalogue(keyword, []),
      /is not recognized/
    );
  }
});

test("unit-level routing prioritizes chapter identity over generic Astartes keywords", () => {
  const routed = resolveFactionForUnit({
    factionKeywords: ["Imperium", "Adeptus Astartes", "Dark Angels"]
  }, "Space Marines");
  assert.equal(routed.faction.id, "dark-angels");
  assert.equal(routed.method, "chapter_keyword");
});

test("generic Astartes units inherit an identified chapter roster default", () => {
  const routed = resolveFactionForUnit({
    factionKeywords: ["Imperium", "Adeptus Astartes"]
  }, "Dark Angels");
  assert.equal(routed.faction.id, "dark-angels");
  assert.equal(routed.method, "chapter_roster_default");
});

test("chapter fallback context can be carried by a mixed-list category without swallowing unrelated units", () => {
  const context = {
    faction: { id: "unaligned-forces", name: "Unaligned Forces" },
    chapterFallback: { id: "dark-angels", name: "Dark Angels", chapter: true }
  };
  const genericAstartes = resolveFactionForUnit({
    factionKeywords: ["Adeptus Astartes"]
  }, context);
  assert.equal(genericAstartes.faction.id, "dark-angels");

  const unknownFortification = resolveFactionForUnit({
    factionKeywords: []
  }, context);
  assert.equal(unknownFortification.faction, null);
  assert.equal(unknownFortification.method, "unresolved");
});

test("unit routing leaves mixed faction keywords unresolved rather than guessing", () => {
  const routed = resolveFactionForUnit({
    factionKeywords: ["Agents of the Imperium", "Astra Militarum"]
  }, "Unaligned Forces");
  assert.equal(routed.faction, null);
  assert.equal(routed.method, "ambiguous_faction_keywords");
  assert.deepEqual(routed.candidates.map(item => item.id).sort(), [
    "agents-of-the-imperium",
    "astra-militarum"
  ]);
});

test("Unaligned Forces is exposed as a catalogue library and never a standalone force", () => {
  const faction = getSupportedFactions().find(item => item.id === "unaligned-forces");
  assert.equal(faction.standaloneForce, false);
  assert.equal(
    resolveFactionForUnit({ factionKeywords: [] }, "Unaligned Forces").faction,
    null
  );
});


test("every standalone catalogue faction name and registered alias routes to its own root", () => {
  const factions = FACTION_CATALOGUES.filter(item => item.id !== "unaligned-forces");
  assert.equal(factions.length,36);
  for (const faction of factions) {
    for (const alias of [faction.name,...faction.aliases]) {
      const routed = resolveFactionForUnit({ factionKeywords: [alias] });
      assert.equal(
        routed.faction?.id,
        faction.id,
        'Expected "' + alias + '" to route to ' + faction.name + "."
      );
    }
  }
});

test("the Unaligned Forces library is the only registry entry that cannot own a force", () => {
  const factions = getSupportedFactions();
  assert.equal(factions.filter(item => item.standaloneForce).length,36);
  assert.deepEqual(
    factions.filter(item => !item.standaloneForce).map(item => item.id),
    ["unaligned-forces"]
  );
});


test("a combined keyword containing multiple chapter identities remains ambiguous with a generic roster fallback", () => {
  const routed = resolveFactionForUnit({
    factionKeywords: ["Adeptus Astartes Dark Angels Blood Angels"]
  }, "Space Marines");

  assert.equal(routed.faction, null);
  assert.equal(routed.method, "ambiguous_chapter_keywords");
  assert.deepEqual(routed.candidates.map(item => item.id).sort(), [
    "blood-angels",
    "dark-angels"
  ]);
});
