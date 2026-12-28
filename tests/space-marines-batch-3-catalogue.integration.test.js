const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { getFactionCatalogueConfig } = require("../catalogue-multi-faction");
const {
  buildCatalogueEntryIndex,
  resolveTopLevelEntry,
  resolveModelEntries,
  matchModelEquipmentOptions
} = require("../catalogue-resolver");
const { buildEquipmentProfilesByName } = require("../catalogue-resolver");

const FIXTURES = path.join(__dirname, "fixtures");
const SPACE_MARINES = path.join(FIXTURES, "space-marines-batch-3-11e");
const GAME_SYSTEM = path.join(FIXTURES, "imperial-knights-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-space-marines-plopbaku-batch-3-v11.html")
  );
}

function loadPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SPACE_MARINES, "Imperium - Space Marines subset.cat"),
    gameSystemXml: readFixture(GAME_SYSTEM, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function modelSummary(report) {
  return (report.models || []).map(model => ({
    name: model.name,
    count: model.count,
    equipment: (model.equipment || []).map(item => item.name).sort()
  }));
}

test("third five-card Space Marines batch is parsed as five independent ALN records", t => {
  const parsed = loadList();

  assert.equal(parsed.points, 820);
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 21);
  assert.deepEqual(parsed.units.map(unit => unit.name), [
    "Escouade Terminator",
    "Héros de Compagnie",
    "Escouade Reiver",
    "Land Speeder",
    "Land Speeder"
  ]);
  assert.equal(parsed.units.filter(unit => unit.name === "Land Speeder").length, 2);
  assert.notEqual(parsed.units[3], parsed.units[4]);
  assert.ok(parsed.units.every(unit =>
    unit.factionKeywords.includes("Adeptus Astartes")
  ));

  const pack = loadPack();
  const factionConfig = getFactionCatalogueConfig({}, { id: "space-marines" });
  const resolution = resolveAlnCatalogueUnits(
    parsed,
    pack,
    factionConfig
  );

  const catalogueContext = [
    pack.rootCatalogue,
    ...(pack.catalogues || []).filter(catalogue =>
      catalogue.id !== pack.rootCatalogue.id
    )
  ];
  const entryIndex = buildCatalogueEntryIndex(catalogueContext);
  const terminatorUnit = parsed.units.find(unit =>
    unit.name === "Escouade Terminator"
  );
  const terminatorEntry = resolveTopLevelEntry(
    pack.rootCatalogue,
    catalogueContext,
    "Terminator Squad",
    terminatorUnit,
    pack.topLevelCatalogues,
    entryIndex
  );
  const terminatorModels = resolveModelEntries(
    terminatorEntry.entryId,
    terminatorEntry.target,
    catalogueContext,
    entryIndex
  );
  const terminatorModel = terminatorModels.find(model =>
    model.name === "Terminator"
  );
  const terminatorScoped = factionConfig.units["Escouade Terminator"];
  const profileIndex = buildEquipmentProfilesByName(
    terminatorUnit,
    factionConfig.equipmentProfileAliases || {}
  );
  const cycloneProbe = matchModelEquipmentOptions(
    terminatorModel,
    [{ name: "Lance-missiles Cyclone", count: 2 }],
    factionConfig.equipmentAliases || {},
    profileIndex
  );
  t.diagnostic(JSON.stringify({
    terminatorModel: {
      directOptions: (terminatorModel.directOptions || []).map(option => ({
        name: option.name,
        entryId: option.entryId,
        profiles: (option.profiles || []).map(profile => profile.name)
      })),
      groups: (function flatten(groups) {
        return (groups || []).flatMap(group => [{
          name: group.name,
          options: (group.options || []).map(option => ({
            name: option.name,
            entryId: option.entryId,
            parentOptionId: option.parentOptionId,
            profiles: (option.profiles || []).map(profile => profile.name)
          }))
        }, ...flatten(group.selectionGroups)]);
      })(terminatorModel.selectionGroups)
    },
    cycloneProbe,
    unitScopedConfig: terminatorScoped
  }, null, 2));
  t.diagnostic(JSON.stringify({
    points: parsed.points,
    cardCount: parsed.units.length,
    modelCount: parsed.units.reduce((sum, unit) => sum + unit.models, 0),
    parsed: parsed.units.map(unit => ({
      unit: unit.name,
      models: unit.models,
      modelBreakdown: unit.modelBreakdown,
      modelCompositionKnown: unit.modelCompositionKnown,
      equipment: unit.equipmentItems,
      modelEquipment: unit.modelEquipment
    })),
    resolution: {
      ready: resolution.ready,
      resolvedUnits: resolution.resolvedUnits.map(unit => unit.name),
      reports: resolution.reports.map(report => ({
        unit: report.unit,
        catalogueUnitName: report.catalogueUnitName,
        matched: report.matched,
        ready: report.ready,
        models: modelSummary(report),
        issues: (report.issues || []).map(issue => ({
          code: issue.code,
          message: issue.message,
          details: (issue.details || []).map(detail =>
            typeof detail === "string" ? detail : detail.name || detail
          )
        }))
      }))
    }
  }, null, 2));

  assert.equal(resolution.reports.length, 5);

  const terminatorReport = resolution.reports.find(report =>
    report.unit === "Escouade Terminator"
  );
  assert.ok(terminatorReport);
  assert.equal(terminatorReport.models.find(model =>
    model.name === "Terminator Sergeant"
  ).count, 1);
  assert.deepEqual(
    terminatorReport.models
      .filter(model => model.name === "Terminator")
      .map(model => model.count)
      .sort((a, b) => a - b),
    [4, 5]
  );
  assert.equal(terminatorReport.ready, false);

  const companyHeroesReport = resolution.reports.find(report =>
    report.unit === "Héros de Compagnie"
  );
  assert.ok(companyHeroesReport);
  assert.equal(companyHeroesReport.models.reduce((sum, model) =>
    sum + model.count, 0
  ), 4);
  assert.ok(companyHeroesReport.models.some(model =>
    model.name === "Company Veteran with heavy bolter"
  ));
  assert.ok(companyHeroesReport.models.some(model =>
    model.name === "Company veteran with bolt rifle"
  ));
  assert.equal(companyHeroesReport.ready, false);

  const reiverReport = resolution.reports.find(report =>
    report.unit === "Escouade Reiver"
  );
  assert.ok(reiverReport);
  assert.equal(reiverReport.models.reduce((sum, model) =>
    sum + model.count, 0
  ), 5);
  assert.equal(reiverReport.ready, true);

  const terminatorReport = resolution.reports.find(report =>
    report.unit === "Escouade Terminator"
  );
  assert.ok(terminatorReport);
  assert.equal(terminatorReport.ready, true);
  assert.ok(terminatorReport.models.some(model =>
    model.equipment.some(item => item.name === "Cyclone Missile Launcher")
  ));

  const landSpeederReports = resolution.reports.filter(report =>
    report.unit === "Land Speeder"
  );
  assert.equal(landSpeederReports.length, 2);
  assert.ok(landSpeederReports.every(report =>
    report.matched === true &&
    report.ready === false &&
    report.models.length === 1 &&
    report.models[0].name === "Land Speeder" &&
    report.issues.length > 0
  ));
  assert.notEqual(landSpeederReports[0], landSpeederReports[1]);
});
