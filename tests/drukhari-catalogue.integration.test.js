const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");

const FIXTURES = path.join(__dirname, "fixtures");
const DRUKHARI = path.join(FIXTURES, "drukhari-11e");
const AELDARI = path.join(FIXTURES, "aeldari-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeUnit(name, modelName, stats, equipmentItems, weapons, models = 1) {
  return {
    name,
    sourceName: name,
    models,
    modelBreakdown: [{ name: modelName, count: models, stats }],
    equipmentItems: equipmentItems.map(item => ({
      name: item.name,
      count: item.count ?? 1
    })),
    modelEquipment: [],
    weapons,
    enhancements: [],
    points: 0,
    isWarlord: false
  };
}

function weapon(name, Range, A, BSWS, S, AP, D) {
  return { name, Range, A, BSWS, S, AP, D };
}

function equipmentNames(report) {
  return report.models.flatMap(model => model.equipment.map(item => item.name)).sort();
}

function findReport(result, unitName) {
  const report = result.reports.find(item => item.unit === unitName);
  assert.ok(report, "Missing report for " + unitName);
  return report;
}

test("source-backed Drukhari entries resolve through the pinned catalogue and preserve partial Cronos wargear", () => {
  const pack = parseCataloguePack({
    rootXml: readFixture(DRUKHARI, "Aeldari - Drukhari.cat"),
    libraryXmls: [
      readFixture(AELDARI, "Aeldari - Aeldari Library.cat")
    ],
    supplementalCatalogueXmls: [
      readFixture(AELDARI, "Aeldari - Craftworlds.cat")
    ],
    gameSystemXml: readFixture(AELDARI, "Warhammer 40,000.gst")
  });

  assert.equal(pack.rootCatalogue.name, "Xenos - Drukhari");
  assert.equal(pack.rootCatalogue.id, "38de-521f-1ce0-44a0");

  const units = [
    makeUnit(
      "Dame Malys",
      "Dame Malys",
      { M:"7", T:"3", SV:"4+", W:"5", LD:"6+", OC:"2", InvSv:"4++" },
      [{ name:"Eventail Rasoir" }, { name:"Lame de la Dame" }],
      [
        weapon("Eventail Rasoir", "Mêlée", "6", "2+", "3", "0", "1"),
        weapon("Lame de la Dame", "Mêlée", "6", "2+", "5", "-3", "3")
      ]
    ),
    makeUnit(
      "Archonte",
      "Archonte",
      { M:"7", T:"3", SV:"4+", W:"4", LD:"6+", OC:"1", InvSv:"2++" },
      [
        { name:"Pistolet éclateur" },
        { name:"Lame dessicante" },
        { name:"Générateur d'Ombre" }
      ],
      [
        weapon("Pistolet éclateur", "12", "1", "2+", "2", "0", "1"),
        weapon("Lame dessicante", "Mêlée", "4", "2+", "3", "-2", "3")
      ]
    ),
    makeUnit(
      "Saccageur",
      "Saccageur",
      { M:"14", T:"8", SV:"4+", W:"10", LD:"7+", OC:"2", InvSv:"6++" },
      [{ name:"Lance de Ténèbres" }, { name:"Ailerons acérés" }],
      [
        weapon("Lance de Ténèbres", "36", "1", "3+", "12", "-3", "D6+2"),
        weapon("Ailerons acérés", "Mêlée", "D3+3", "4+", "6", "-1", "1")
      ]
    ),
    makeUnit(
      "Venom",
      "Venom",
      { M:"14", T:"6", SV:"4+", W:"6", LD:"7+", OC:"1", InvSv:"6++" },
      [{ name:"Canon éclateur", count:2 }, { name:"Ailerons acérés" }],
      [
        weapon("Canon éclateur", "36", "3", "3+", "3", "-1", "2"),
        weapon("Ailerons acérés", "Mêlée", "3", "4+", "5", "-1", "1")
      ]
    ),
    makeUnit(
      "Cronos",
      "Cronos",
      { M:"7", T:"7", SV:"3+", W:"7", LD:"7+", OC:"2", InvSv:"6++" },
      [
        { name:"Siphon mental", count:2 },
        { name:"Vortex mental", count:1 },
        { name:"Tentacules psychophages", count:2 }
      ],
      [
        weapon("Siphon mental", "12", "D6", "N/A", "5", "-1", "1"),
        weapon("Vortex mental", "18", "D6", "3+", "5", "-1", "1"),
        weapon("Tentacules psychophages", "Mêlée", "6", "3+", "5", "-1", "1")
      ],
      2
    ),
    makeUnit(
      "Ravageur",
      "Ravageur",
      { M:"14", T:"9", SV:"4+", W:"11", LD:"7+", OC:"3", InvSv:"6++" },
      [{ name:"Lance de Ténèbres", count:3 }, { name:"Ailerons acérés" }],
      [
        weapon("Lance de Ténèbres", "36", "1", "3+", "12", "-3", "D6+2"),
        weapon("Ailerons acérés", "Mêlée", "3", "4+", "6", "-1", "1")
      ]
    ),
    makeUnit(
      "Ravageur",
      "Ravageur",
      { M:"14", T:"9", SV:"4+", W:"11", LD:"7+", OC:"3", InvSv:"6++" },
      [{ name:"Canon désintégrateur", count:3 }, { name:"Ailerons acérés" }],
      [
        weapon("Canon désintégrateur", "36", "3", "3+", "6", "-3", "2"),
        weapon("Ailerons acérés", "Mêlée", "3", "4+", "6", "-1", "1")
      ]
    )
  ];

  const result = resolveAlnCatalogueUnits({ units }, pack);
  assert.equal(result.ready, true, JSON.stringify(result.issues, null, 2));
  assert.equal(result.resolvedUnits.length, units.length);
  assert.equal(result.reports.length, units.length);
  assert.ok(result.reports.every(report => report.ready));

  assert.deepEqual(equipmentNames(findReport(result, "Dame Malys")), [
    "Lady's Blade",
    "Razor fan"
  ]);
  assert.deepEqual(equipmentNames(findReport(result, "Archonte")), [
    "Huskblade",
    "Shadowfield",
    "Splinter pistol"
  ]);
  assert.deepEqual(equipmentNames(findReport(result, "Saccageur")), [
    "Bladevanes and chainsnares",
    "Dark lance"
  ]);
  const venomGear = findReport(result, "Venom").models[0].equipment
    .map(item => [item.name, item.count])
    .sort((a,b) => a[0].localeCompare(b[0]));
  assert.deepEqual(venomGear, [
    ["Bladevanes", 1],
    ["Splinter cannon", 2]
  ]);

  const ravagerReports = result.reports.filter(report => report.unit === "Ravageur");
  assert.equal(ravagerReports.length, 2);
  const lanceRavagerGear = ravagerReports.find(report =>
    report.models[0].equipment.some(item => item.name === "Dark lance")
  ).models[0].equipment;
  const disintegratorRavagerGear = ravagerReports.find(report =>
    report.models[0].equipment.some(item => item.name === "Disintegrator cannon")
  ).models[0].equipment;
  assert.equal(lanceRavagerGear.find(item => item.name === "Dark lance")?.count, 3);
  assert.equal(disintegratorRavagerGear.find(item => item.name === "Disintegrator cannon")?.count, 3);
  assert.equal(lanceRavagerGear.find(item => item.name === "Bladevanes")?.count, 1);
  assert.equal(disintegratorRavagerGear.find(item => item.name === "Bladevanes")?.count, 1);

  const cronos = findReport(result, "Cronos");
  assert.deepEqual(cronos.models.map(model => model.count).sort(), [1,1]);
  assert.ok(cronos.models.some(model =>
    model.equipment.some(item => item.name === "Spirit vortex") &&
    model.equipment.some(item => item.name === "Spirit syphon") &&
    model.equipment.some(item => item.name === "Spirit-leech tentacles")
  ));
  assert.ok(cronos.models.some(model =>
    model.equipment.some(item => item.name === "None") &&
    model.equipment.some(item => item.name === "Spirit syphon") &&
    model.equipment.some(item => item.name === "Spirit-leech tentacles")
  ));
});
