const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");

function fakePack(faction) {
  return {
    faction,
    pack: {
      rootCatalogue: {
        id: "root-" + faction.id,
        name: faction.name,
        library: false,
        revision: "1"
      },
      gameSystem: {
        id: "system-11e",
        name: "Warhammer 40,000",
        revision: "10602",
        forceEntries: [{ id: "army-roster", name: "Army Roster" }],
        costTypes: [{ id: "points", name: "pts" }]
      }
    },
    summary: {
      catalogue: { id: "root-" + faction.id, name: faction.name },
      gameSystem: { id: "system-11e" },
      libraryCount: 1,
      supplementalCatalogueCount: 1
    },
    source: { name: "fixture" }
  };
}

function fakeResolver(data) {
  return {
    ready: true,
    resolvedUnits: data.units.map(unit => ({
      alnUnit: unit,
      resolvedEntry: {
        entryId: "entry-" + unit.name,
        target: { name: unit.name }
      },
      loadout: { ready: true, models: [] }
    })),
    reports: data.units.map(unit => ({
      unit: unit.name,
      matched: true,
      ready: true,
      issues: []
    })),
    issues: []
  };
}

test("Plopbaku five-card ALN source parses and routes generic Astartes separately from Deathwatch", async () => {
  const fixture = path.join(
    __dirname,
    "fixtures",
    "aln-space-marines-plopbaku-five-card-v11.html"
  );
  const html = fs.readFileSync(fixture, "utf8");
  const data = extractAlnListJson(html);

  assert.equal(data.title, "Space Marines : 2000 par Plopbaku");
  assert.equal(data.units.length, 5);
  assert.equal(data.points, 460);
  assert.equal(data.units.reduce((sum, unit) => sum + unit.models, 0), 9);
  assert.deepEqual(data.units.map(unit => unit.points), [45, 75, 70, 195, 75]);
  assert.deepEqual(data.units.map(unit => unit.name), [
    "Apothicaire",
    "Capitaine en Armure Phobos",
    "Impulsor",
    "[DW] Escouade Terminator de la Deathwatch",
    "Doyen en armure Terminator"
  ]);
  assert.deepEqual(data.units.slice(0, 3).map(unit => unit.factionKeywords), [
    ["Adeptus Astartes"],
    ["Adeptus Astartes"],
    ["Adeptus Astartes"]
  ]);
  assert.deepEqual(data.units.slice(3).map(unit => unit.factionKeywords), [
    ["Adeptus Astartes", "Deathwatch"],
    ["Adeptus Astartes"]
  ]);

  const loadedFactions = [];
  const configs = new Map();
  const factions = {
    "Space Marines": { id: "space-marines", name: "Space Marines" },
    "Deathwatch": { id: "deathwatch", name: "Deathwatch" }
  };
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async name => {
      const faction = factions[name];
      assert.ok(faction, "Unexpected faction catalogue request: " + name);
      loadedFactions.push(faction.id);
      return fakePack(faction);
    },
    resolveAlnCatalogueUnits: (subset, pack, config) => {
      configs.set(pack.rootCatalogue.name, config);
      return fakeResolver(subset);
    }
  });

  assert.deepEqual(loadedFactions, ["space-marines", "deathwatch"]);
  assert.deepEqual(
    result.reports.map(report => report.factionId),
    ["space-marines", "space-marines", "space-marines", "deathwatch", "space-marines"]
  );
  assert.equal(result.groups.length, 2);
  assert.equal(
    configs.get("Space Marines").unitAliases["Apothicaire"],
    "Apothecary"
  );
  assert.equal(
    configs.get("Deathwatch").unitAliases["Apothicaire"],
    undefined
  );
  assert.equal(
    configs.get("Space Marines").unitAliases["Doyen en armure Terminator"],
    "Ancient in Terminator Armour"
  );
  assert.equal(
    configs.get("Space Marines").equipmentAliases["Bordée Grêle d'Acier Céleste"],
    "Ironhail skytalon array"
  );
  assert.equal(
    configs.get("Deathwatch").unitAliases["Doyen en armure Terminator"],
    undefined
  );
});

test("Plopbaku second five-card ALN batch parses model counts and stays on generic Space Marines root", async () => {
  const fixture = path.join(
    __dirname,
    "fixtures",
    "aln-space-marines-plopbaku-batch-2-v11.html"
  );
  const html = fs.readFileSync(fixture, "utf8");
  const data = extractAlnListJson(html);

  assert.equal(data.title, "Space Marines : 2000 par Plopbaku");
  assert.equal(data.units.length, 5);
  assert.equal(data.points, 455);
  assert.equal(data.units.reduce((sum, unit) => sum + unit.models, 0), 15);
  assert.deepEqual(data.units.map(unit => unit.points), [85, 85, 85, 100, 100]);
  assert.deepEqual(data.units.map(unit => unit.name), [
    "Escouade Eliminator",
    "Escouade Eliminator",
    "Escouade Eliminator",
    "Escouade Eradicator avec fusils fuseurs",
    "Escouade Eradicator avec fusils fuseurs"
  ]);
  assert.deepEqual(
    data.units.map(unit => unit.modelBreakdown.map(model => [model.name, model.count])),
    [
      [["Sergent Eliminator", 1], ["Escouade Eliminator", 2]],
      [["Sergent Eliminator", 1], ["Escouade Eliminator", 2]],
      [["Sergent Eliminator", 1], ["Escouade Eliminator", 2]],
      [["Sergent Eradicator", 1], ["Escouade Eradicator avec fusils fuseurs", 2]],
      [["Sergent Eradicator", 1], ["Escouade Eradicator avec fusils fuseurs", 2]]
    ]
  );
  assert.ok(data.units.every(unit => unit.modelCompositionKnown === true));
  assert.ok(data.units.every(unit =>
    JSON.stringify(unit.factionKeywords) === JSON.stringify(["Adeptus Astartes"])
  ));

  const loadedFactions = [];
  const configs = new Map();
  const result = await resolveAlnMultiFactionCatalogueUnits(data, {}, {
    loadFactionCataloguePack: async name => {
      assert.equal(name, "Space Marines");
      loadedFactions.push(name);
      return fakePack({ id: "space-marines", name: "Space Marines" });
    },
    resolveAlnCatalogueUnits: (subset, pack, config) => {
      configs.set(pack.rootCatalogue.name, config);
      return fakeResolver(subset);
    }
  });

  assert.deepEqual(loadedFactions, ["Space Marines"]);
  assert.deepEqual(result.reports.map(report => report.factionId), [
    "space-marines",
    "space-marines",
    "space-marines",
    "space-marines",
    "space-marines"
  ]);
  assert.equal(result.groups.length, 1);
  assert.equal(
    configs.get("Space Marines").units["Escouade Eliminator"].modelAliases["Sergent Eliminator"],
    "Eliminator Sergeant"
  );
  assert.equal(
    configs.get("Space Marines").units["Escouade Eradicator avec fusils fuseurs"].equipmentAliases["Multi-fuseur"],
    "Multi-melta"
  );
});
