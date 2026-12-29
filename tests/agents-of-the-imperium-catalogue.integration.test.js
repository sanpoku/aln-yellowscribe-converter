const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { extractAlnListJson } = require("../converter");
const { parseCataloguePack } = require("../catalogue-xml");
const { getSupportedFactions } = require("../catalogue-source");
const { resolveAlnMultiFactionCatalogueUnits } = require("../catalogue-multi-faction");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");
const JSZip = require("jszip");
const cheerio = require("cheerio");

const FIXTURES = path.join(__dirname, "fixtures");
const GREY_KNIGHTS = path.join(FIXTURES, "grey-knights-11e");
const AGENTS = path.join(FIXTURES, "agents-of-the-imperium-11e");
const SORORITAS = path.join(FIXTURES, "sororitas-11e");
const SHARED = path.join(FIXTURES, "admech-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function loadList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-grey-knights-pandeus-v11.html")
  );
}

function loadPack(rootXml, libraryXml) {
  const pack = parseCataloguePack({
    rootXml,
    libraryXmls: [libraryXml],
    gameSystemXml: readFixture(GREY_KNIGHTS, "Warhammer 40,000.gst")
  });
  pack.topLevelCatalogues = [pack.rootCatalogue];
  return pack;
}

function loadKevtorList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-grey-knights-kevtor-meta-v11.html")
  );
}

function loadVindicareList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-sororitas-dreamis-vindicare-aop-2026.html")
  );
}

function loadDeathwatchList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-deathwatch-gnoblare-kroyle.html")
  );
}
function loadAmaguedonList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-zitrus-amaguedon.html")
  );
}

function loadAntManList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-antman-500.html")
  );
}

function loadDavoutList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-davout-1000.html")
  );
}

function loadLuciferAbitesList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-lucifer-abites.html")
  );
}

function loadMorzathRadicauxList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-morzath-radicaux.html")
  );
}

function loadSiusSilenceList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-sius-silence.html")
  );
}

function loadLoloTestPointsList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-lolo-teste-poins.html")
  );
}

function loadHardalDeathwatchList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-hardal-deathwatch.html")
  );
}
function loadSororitasPack() {
  const pack = parseCataloguePack({
    rootXml: readFixture(SORORITAS, "Imperium - Adepta Sororitas.cat"),
    libraryXmls: [
      readFixture(SHARED, "Library - Titans.cat"),
      readFixture(SHARED, "Imperium - Agents of the Imperium Library.cat"),
      readFixture(SHARED, "Imperium - Imperial Knights - Library.cat")
    ],
    gameSystemXml: readFixture(SHARED, "Warhammer 40,000.gst")
  });
  return {
    pack,
    summary: { catalogue: { name: "Imperium - Adepta Sororitas" } }
  };
}

function makePacks() {
  const greyKnightsLibrary = readFixture(
    GREY_KNIGHTS,
    "Imperium - Agents of the Imperium library subset.cat"
  );
  const agentsLibrary = readFixture(
    AGENTS,
    "Imperium - Agents of the Imperium Library.cat"
  );
  return {
    "Grey Knights": {
      pack: loadPack(
        readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
        greyKnightsLibrary
      ),
      summary: { catalogue: { name: "Imperium - Grey Knights" } }
    },
    "Agents of the Imperium": {
      pack: loadPack(
        readFixture(AGENTS, "Imperium - Agents of the Imperium.cat"),
        agentsLibrary
      ),
      summary: { catalogue: { name: "Imperium - Agents of the Imperium" } }
    },
    "Adepta Sororitas": loadSororitasPack()
  };
}

test("Pandeus Grey Knights list routes its Eversor ally to the dedicated Agents root", async () => {
  const parsed = loadList();
  const packs = makePacks();

  assert.equal(parsed.title, "Grey Knights : Gk V11 par Pandeus");
  assert.equal(parsed.points, 1975);
  assert.equal(parsed.units.length, 14);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 46);
  assert.equal(packs["Agents of the Imperium"].pack.rootCatalogue.name, "Imperium - Agents of the Imperium");
  assert.equal(packs["Agents of the Imperium"].pack.rootCatalogue.id, "b00-cd86-4b4c-97ba");
  assert.equal(packs["Agents of the Imperium"].pack.rootCatalogue.revision, "10602");

  const eversorSource = parsed.units.find(unit => unit.name === "Assassin Eversor");
  assert.ok(eversorSource);
  assert.equal(eversorSource.points, 110);
  assert.equal(eversorSource.models, 1);
  assert.ok(eversorSource.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));
  assert.deepEqual(
    eversorSource.equipmentItems.map(item => item.name).sort(),
    ["Pistolet Executioner", "Épée énergétique et neuro-gantelet"].sort()
  );

  const supported = getSupportedFactions().filter(faction =>
    ["grey-knights", "agents-of-the-imperium"].includes(faction.id)
  );
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.reports.length, parsed.units.length);
  assert.equal(resolution.groups.length, 2);
  assert.equal(resolution.selectedFactions.length, 2);

  const eversorReport = resolution.reports.find(report => report.unit === "Assassin Eversor");
  assert.ok(eversorReport);
  assert.equal(eversorReport.factionId, "agents-of-the-imperium");
  assert.equal(eversorReport.routingMethod, "unit_keyword");
  assert.equal(eversorReport.matched, true);
  assert.equal(eversorReport.ready, true);
  assert.deepEqual(
    eversorReport.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Executioner pistol", "Power sword and neuro gauntlet"].sort()
  );

  const agentsGroup = resolution.groups.find(group =>
    group.faction.id === "agents-of-the-imperium"
  );
  assert.ok(agentsGroup);
  assert.equal(agentsGroup.resolution.reports.length, 1);
  assert.equal(agentsGroup.resolution.resolvedUnits.length, 1);
  assert.equal(agentsGroup.imported.pack.rootCatalogue.id, "b00-cd86-4b4c-97ba");

  assert.equal(resolution.ready, false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );

  const forces = resolution.groups
    .filter(group => group.resolution.resolvedUnits.length > 0)
    .map(group => ({
      pack: group.imported.pack,
      units: group.resolution.resolvedUnits,
      forceName: group.faction.name
    }));
  const archive = await buildResolvedRosterArchive({
    title: parsed.title,
    forces
  });

  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);

  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const rosterForces = $("roster > forces > force");
  const agentForce = rosterForces.filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  assert.equal(agentForce.attr("catalogueRevision"), "10602");
  const agentSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Eversor Assassin");
  assert.equal(agentSelection.length, 1);
  assert.equal(agentSelection.children("costs").length, 0);
});


test("Kevtor Grey Knights list routes its Callidus ally to the dedicated Agents root", async () => {
  const parsed = loadKevtorList();
  const packs = makePacks();

  assert.equal(parsed.title, "Grey Knights : Meta GK [2000 points]");
  assert.equal(parsed.points, 1985);
  assert.equal(parsed.units.length, 11); // Keeps the attached leader as a separate card record; ALN footer counts 10 independent units.
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 40);

  const callidusSource = parsed.units.find(unit => unit.name === "Assassin Callidus");
  assert.ok(callidusSource);
  assert.equal(callidusSource.points, 100);
  assert.equal(callidusSource.models, 1);
  assert.ok(callidusSource.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));
  assert.deepEqual(
    callidusSource.equipmentItems.map(item => item.name).sort(),
    ["Neuro-lacérateur", "Épée de phase et lames empoisonnées"].sort()
  );

  const supported = getSupportedFactions().filter(faction =>
    ["grey-knights", "agents-of-the-imperium"].includes(faction.id)
  );
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.reports.length, parsed.units.length);
  assert.equal(resolution.groups.length, 2);
  assert.equal(resolution.ready, false);

  const callidusReport = resolution.reports.find(report => report.unit === "Assassin Callidus");
  assert.ok(callidusReport);
  assert.equal(callidusReport.factionId, "agents-of-the-imperium");
  assert.equal(callidusReport.routingMethod, "unit_keyword");
  assert.equal(callidusReport.matched, true);
  assert.equal(callidusReport.ready, true);
  assert.deepEqual(
    callidusReport.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Neural shredder", "Phase sword and poison blades"].sort()
  );

  const agentsGroup = resolution.groups.find(group =>
    group.faction.id === "agents-of-the-imperium"
  );
  assert.ok(agentsGroup);
  assert.equal(agentsGroup.resolution.reports.length, 1);
  assert.equal(agentsGroup.resolution.resolvedUnits.length, 1);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );

  const forces = resolution.groups
    .filter(group => group.resolution.resolvedUnits.length > 0)
    .map(group => ({
      pack: group.imported.pack,
      units: group.resolution.resolvedUnits,
      forceName: group.faction.name
    }));
  const archive = await buildResolvedRosterArchive({
    title: parsed.title,
    forces
  });

  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const agentSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Callidus Assassin");
  assert.equal(agentSelection.length, 1);
  assert.equal(agentSelection.children("costs").length, 0);
});


test("Morrdred Agents roster resolves Draxus against the pinned Agents catalogue profiles", async () => {
  const sourceRoster = extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-morrdred-v10.html")
  );
  assert.equal(sourceRoster.points, 2005);
  assert.equal(
    sourceRoster.units.reduce((sum, unit) => sum + unit.models, 0),
    77
  );

  const draxusSource = sourceRoster.units.find(
    unit => unit.name === "Inquisitrice Draxus"
  );
  assert.ok(draxusSource);
  assert.equal(draxusSource.points, 75);
  assert.equal(draxusSource.models, 1);
  assert.ok(draxusSource.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));
  assert.deepEqual(
    draxusSource.equipmentItems.map(item => item.name).sort(),
    ["Chantedeuil", "Gantelet énergétique", "Tempête psychique"].sort()
  );

  // Isolate the source card under test; the historical 2,005-point roster
  // contains unrelated V10-era entries and is not treated as an exportable army.
  const parsed = {
    ...sourceRoster,
    title: "Morrdred Draxus card compatibility",
    units: [draxusSource],
    points: draxusSource.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 1);
  assert.equal(resolution.groups.length, 1);
  const draxusReport = resolution.reports[0];
  assert.equal(draxusReport.factionId, "agents-of-the-imperium");
  assert.equal(draxusReport.routingMethod, "unit_keyword");
  assert.equal(draxusReport.matched, true);
  assert.equal(draxusReport.ready, true);
  assert.deepEqual(
    draxusReport.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Dirgesinger", "Power fist", "Psychic Tempest"].sort()
  );

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const draxusSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Inquisitor Draxus");
  assert.equal(draxusSelection.length, 1);
  assert.equal(draxusSelection.children("costs").length, 0);
});

test("DreamIsCollapsing mixed Sororitas roster routes all 22 cards without unit point data", async () => {
  const sourceRoster = loadVindicareList();
  const expectedAgentsCards = new Set([
    "Assassin Vindicare",
    "[Legends] Inquisiteur Ostromandeus",
    "Agents Inquisitoriaux"
  ]);
  const { points: _rosterPoints, ...rosterWithoutPoints } = sourceRoster;
  const routingInput = {
    ...rosterWithoutPoints,
    title: "Mixed Sororitas and Agents routing regression",
    units: sourceRoster.units.map(({ points: _unitPoints, ...unit }) => unit)
  };

  assert.equal(routingInput.units.length, 22);
  assert.ok(routingInput.units.every(unit => !Object.hasOwn(unit, "points")));
  assert.ok(!Object.hasOwn(routingInput, "points"));

  const supported = getSupportedFactions().filter(faction =>
    ["adepta-sororitas", "agents-of-the-imperium"].includes(faction.id)
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(routingInput, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.reports.length, 22);
  assert.equal(resolution.groups.length, 2);
  assert.deepEqual(
    resolution.selectedFactions.map(faction => faction.id).sort(),
    ["adepta-sororitas", "agents-of-the-imperium"]
  );

  const agentsReports = resolution.reports.filter(report =>
    report.factionId === "agents-of-the-imperium"
  );
  const sororitasReports = resolution.reports.filter(report =>
    report.factionId === "adepta-sororitas"
  );
  assert.equal(agentsReports.length, 3);
  assert.equal(sororitasReports.length, 19);
  assert.deepEqual(
    agentsReports.map(report => report.unit).sort(),
    [...expectedAgentsCards].sort()
  );
  assert.ok(
    resolution.reports.every(report =>
      report.routingMethod === "unit_keyword" && report.factionId
    ),
    "Every card must be routed by its own ALN faction keyword, not by the roster majority."
  );

  const agentsGroup = resolution.groups.find(group =>
    group.faction.id === "agents-of-the-imperium"
  );
  const sororitasGroup = resolution.groups.find(group =>
    group.faction.id === "adepta-sororitas"
  );
  assert.equal(agentsGroup?.imported.pack.rootCatalogue.id, "b00-cd86-4b4c-97ba");
  assert.equal(sororitasGroup?.imported.pack.rootCatalogue.id, "b39e-4401-8f3e-fdf7");
});

test("DreamIsCollapsing Sororitas list resolves Vindicare against the Agents catalogue", async () => {
  const sourceRoster = loadVindicareList();
  const vindicareSource = sourceRoster.units.find(unit => unit.name === "Assassin Vindicare");
  assert.ok(vindicareSource);
  assert.equal(vindicareSource.models, 1);
  assert.ok(vindicareSource.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium"));
  assert.deepEqual(vindicareSource.equipmentItems.map(item => item.name).sort(), [
    "Couteau de combat de Vindicare", "Fusil Exitus", "Pistolet Exitus"
  ].sort());

  const { points: _rosterPoints, ...rosterWithoutPoints } = sourceRoster;
  const { points: _unitPoints, ...vindicareWithoutPoints } = vindicareSource;
  const parsed = {
    ...rosterWithoutPoints,
    title: "Vindicare card compatibility",
    units: [vindicareWithoutPoints]
  };
  const supported = getSupportedFactions().filter(faction => faction.id === "agents-of-the-imperium");
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.deepEqual(report.models.flatMap(model => model.equipment.map(item => item.name)).sort(), [
    "Exitus pistol", "Exitus rifle", "Vindicare combat knife"
  ].sort());

  const archive = await buildResolvedRosterArchiveFromResolution({ resolution, title: parsed.title });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const selection = agentForce.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Vindicare Assassin"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.attr("name"), "Vindicare Assassin");
  assert.equal(selection.children("costs").length, 0);
  assert.equal($("roster > costs").length, 0);
});

test("Zitrus Amaguedon resolves all four Assassin datasheets into a complete Agents ROSZ", async () => {
  const parsed = loadAmaguedonList();
  assert.equal(parsed.points, 455);
  assert.equal(parsed.units.length, 4);
  assert.equal(parsed.units.reduce((sum, unit) => sum + unit.models, 0), 4);

  const expectedCards = {
    "Assassin Callidus": {
      points: 115,
      catalogueName: "Callidus Assassin",
      equipment: ["Neural shredder", "Phase sword and poison blades"]
    },
    "Assassin Culexus": {
      points: 95,
      catalogueName: "Culexus Assassin",
      equipment: ["Animus speculum", "Life-draining touch"]
    },
    "Assassin Eversor": {
      points: 115,
      catalogueName: "Eversor Assassin",
      equipment: ["Executioner pistol", "Power sword and neuro gauntlet"]
    },
    "Assassin Vindicare": {
      points: 130,
      catalogueName: "Vindicare Assassin",
      equipment: ["Exitus pistol", "Exitus rifle", "Vindicare combat knife"]
    }
  };
  assert.deepEqual(parsed.units.map(unit => unit.name).sort(), Object.keys(expectedCards).sort());
  for (const [sourceName, expected] of Object.entries(expectedCards)) {
    const sourceUnit = parsed.units.find(unit => unit.name === sourceName);
    assert.equal(sourceUnit.points, expected.points);
    assert.equal(sourceUnit.models, 1);
    assert.ok(sourceUnit.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium"));
  }

  const supported = getSupportedFactions().filter(faction => faction.id === "agents-of-the-imperium");
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 4);
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].faction.id, "agents-of-the-imperium");
  for (const [sourceName, expected] of Object.entries(expectedCards)) {
    const report = resolution.reports.find(item => item.unit === sourceName);
    assert.ok(report);
    assert.equal(report.factionId, "agents-of-the-imperium");
    assert.equal(report.routingMethod, "unit_keyword");
    assert.equal(report.matched, true);
    assert.equal(report.ready, true);
    assert.equal(report.catalogueUnitName, expected.catalogueName);
    assert.deepEqual(report.models.flatMap(model => model.equipment.map(item => item.name)).sort(), expected.equipment.slice().sort());
  }

  const archive = await buildResolvedRosterArchiveFromResolution({ resolution, title: parsed.title });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selections = forces.children("selections").children("selection");
  assert.equal(selections.length, 4);
  for (const expected of Object.values(expectedCards)) {
    const selection = selections.filter((_, item) => $(item).attr("name") === expected.catalogueName);
    assert.equal(selection.length, 1);
    assert.equal(selection.children("costs").length, 0);
  }
});

test("Gnoblare full Deathwatch source preserves all eight cards and blocks incomplete roster export", async () => {
  const sourceRoster = loadDeathwatchList();

  assert.equal(sourceRoster.units.length, 8);
  assert.equal(
    sourceRoster.units.reduce((sum, unit) => sum + unit.models, 0),
    25
  );
  assert.deepEqual(
    sourceRoster.units.map(unit => unit.name).sort(),
    [
      "Assassin Culexus",
      "Capitaine du Guet Artemis",
      "Corvus Blackstar",
      "Inquisiteur Kroyle",
      "Kill Team de la Deathwatch",
      "Kill Team de la Deathwatch",
      "Kill Team de la Deathwatch",
      "Maître du Guet"
    ].sort()
  );
  assert.ok(sourceRoster.units.every(unit =>
    unit.factionKeywords.some(value =>
      value.toLowerCase() === "agents de l'imperium"
    )
  ));

  const killTeams = sourceRoster.units.filter(unit =>
    unit.name === "Kill Team de la Deathwatch"
  );
  assert.deepEqual(
    killTeams.map(unit => unit.models).sort((a,b) => a-b),
    [5, 5, 10]
  );

  const parsed = {
    ...sourceRoster,
    title: "Gnoblare full Deathwatch source routing coverage"
  };
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.reports.length, 8);
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.selectedFactions.length, 1);
  assert.ok(resolution.reports.every(report =>
    report.factionId === "agents-of-the-imperium" &&
    report.routingMethod === "unit_keyword" &&
    report.matched === true
  ));

  const reportFor = name => resolution.reports.find(report => report.unit === name);
  assert.equal(reportFor("Inquisiteur Kroyle").ready, true);
  assert.equal(reportFor("Capitaine du Guet Artemis").ready, false);
  assert.equal(reportFor("Maître du Guet").ready, false);

  const killTeamReports = resolution.reports.filter(report =>
    report.unit === "Kill Team de la Deathwatch"
  );
  assert.equal(killTeamReports.length, 3);
  assert.ok(killTeamReports.every(report =>
    !report.ready &&
    report.issues.some(issue => issue.code === "unresolved_models")
  ));

  assert.equal(resolution.ready, false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Gnoblare Deathwatch list resolves Inquisitor Kroyle against the Agents catalogue", async () => {
  const sourceRoster = loadDeathwatchList();
  const kroyleSource = sourceRoster.units.find(unit => unit.name === "Inquisiteur Kroyle");
  assert.ok(kroyleSource);
  assert.equal(kroyleSource.points, 100);
  assert.equal(kroyleSource.models, 1);
  assert.ok(kroyleSource.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium"));
  assert.deepEqual(kroyleSource.equipmentItems.map(item => item.name).sort(), [
    "Griffes et dents de Garralisk",
    "Lame de boucher",
    "Mitraillette",
    "Toxocycleur jindarien"
  ].sort());

  const parsed = { ...sourceRoster, title: "Inquisitor Kroyle card compatibility", units: [kroyleSource], points: kroyleSource.points };
  const supported = getSupportedFactions().filter(faction => faction.id === "agents-of-the-imperium");
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.equal(report.catalogueUnitName, "Inquisitor Kroyle");
  assert.deepEqual(report.models.flatMap(model => model.equipment.map(item => item.name)).sort(), [
    "Butcher blade",
    "Garralisk's claws and teeth",
    "Jindarii tox-cycler",
    "Stubcarbine"
  ].sort());

  const archive = await buildResolvedRosterArchiveFromResolution({ resolution, title: parsed.title });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Inquisitor Kroyle"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.children("costs").length, 0);
});

test("Deathwatch Artemis and Watch Master remain blocked on conflicting weapon profiles", async () => {
  const sourceRoster = loadDeathwatchList();
  const artemis = sourceRoster.units.find(unit => unit.name === "Capitaine du Guet Artemis");
  const watchMaster = sourceRoster.units.find(unit => unit.name === "Maître du Guet");
  assert.ok(artemis);
  assert.ok(watchMaster);
  assert.equal(artemis.points, 75);
  assert.equal(watchMaster.points, 105);
  assert.ok([artemis, watchMaster].every(unit =>
    unit.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium")
  ));

  const hellfire = artemis.weapons.find(weapon => weapon.name === "Hellfire Extremis");
  const masterWeapon = artemis.weapons.find(weapon => weapon.name === "Arme énergétique de maître");
  const vigilMelee = watchMaster.weapons.find(weapon => weapon.name === "Lance de Veilleur - Mêlée");
  const vigilRanged = watchMaster.weapons.find(weapon => weapon.name === "Lance de Veilleur - Tir");
  assert.equal(hellfire.A, "D6");
  assert.equal(masterWeapon.S, "5");
  assert.equal(vigilMelee.D, "D3");
  assert.equal(vigilRanged.S, "4");

  const parsed = {
    ...sourceRoster,
    title: "Deathwatch Agents profile-boundary check",
    units: [artemis, watchMaster],
    points: artemis.points + watchMaster.points
  };
  const supported = getSupportedFactions().filter(faction => faction.id === "agents-of-the-imperium");
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.length, 2);
  for (const report of resolution.reports) {
    assert.equal(report.matched, true);
    assert.equal(report.ready, false);
    assert.ok(report.issues.length > 0);
  }
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
});

test("ANT-MAN Navigator and Ministorum Priest cards resolve under the Agents catalogue", async () => {
  const sourceRoster = loadAntManList();
  const cards = [
    { sourceName: "Navigateur", points: 60, catalogueName: "Navigator", equipment: ["Force-orb cane", "Laspistol"] },
    { sourceName: "Prêtre du Ministorum", points: 40, catalogueName: "Ministorum Priest", equipment: ["Zealot's vindictor"] },
    { sourceName: "Inquisiteur", points: 55, catalogueName: "Inquisitor", equipment: ["Combi-weapon", "Psychic Shock Wave", "Force weapon", "Psychic Gifts"] }
  ];
  const supported = getSupportedFactions().filter(faction => faction.id === "agents-of-the-imperium");
  const packs = makePacks();

  for (const card of cards) {
    const sourceUnit = sourceRoster.units.find(unit => unit.name === card.sourceName);
    assert.ok(sourceUnit, card.sourceName + " source card is present");
    assert.equal(sourceUnit.points, card.points);
    assert.equal(sourceUnit.models, 1);
    assert.ok(sourceUnit.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium"));

    const parsed = { ...sourceRoster, title: card.catalogueName + " compatibility", units: [sourceUnit], points: sourceUnit.points };
    const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
      getSupportedFactions: () => supported,
      loadFactionCataloguePack: async name => {
        const loaded = packs[name];
        if (!loaded) throw new Error("Unexpected faction pack request: " + name);
        return loaded;
      },
      resolveAlnCatalogueUnits
    });

    assert.equal(resolution.ready, true, card.catalogueName + " resolves fully");
    assert.equal(resolution.reports.length, 1);
    const report = resolution.reports[0];
    assert.equal(report.factionId, "agents-of-the-imperium");
    assert.equal(report.routingMethod, "unit_keyword");
    assert.equal(report.matched, true);
    assert.equal(report.ready, true);
    assert.equal(report.catalogueUnitName, card.catalogueName);
    assert.deepEqual(report.models.flatMap(model => model.equipment.map(item => item.name)).sort(), card.equipment.slice().sort());

    const archive = await buildResolvedRosterArchiveFromResolution({ resolution, title: parsed.title });
    assert.ok(Buffer.isBuffer(archive.buffer));
    const opened = await JSZip.loadAsync(archive.buffer);
    const files = Object.values(opened.files).filter(file => !file.dir);
    assert.equal(files.length, 1);
    const xml = await files[0].async("string");
    const $ = cheerio.load(xml, { xmlMode: true });
    assert.equal($("roster > costs").length, 0);
    const force = $("roster > forces > force");
    assert.equal(force.length, 1);
    assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
    const selection = force.children("selections").children("selection").filter((_, item) => $(item).attr("name") === card.catalogueName);
    assert.equal(selection.length, 1);
    assert.equal(selection.children("costs").length, 0);
  }
});



test("ANT-MAN Rogue Trader Entourage exports as a complete Agents ROSZ card", async () => {
  const sourceRoster = loadAntManList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Entourage de Libre Marchand"
  );
  assert.ok(sourceUnit);
  assert.equal(sourceUnit.points, 75);
  assert.equal(sourceUnit.models, 4);

  const parsed = {
    ...sourceRoster,
    title: "ANT-MAN Rogue Trader Entourage",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.equal(report.catalogueUnitName, "Rogue Trader Entourage");
  assert.deepEqual(
    report.models.map(model => ({
      name: model.name,
      count: model.count,
      equipment: model.equipment.map(item => item.name).sort()
    })).sort((left,right) => left.name.localeCompare(right.name)),
    [
      { name: "Death Cult Assassin", count: 1, equipment: ["Dartmask", "Death Cult power blade"] },
      { name: "Lectro-Maester", count: 1, equipment: ["Close combat weapon", "Voltaic pistol"] },
      { name: "Rejuvenat Adept", count: 1, equipment: ["Close combat weapon", "Healing serum", "Laspistol"] },
      { name: "Rogue Trader", count: 1, equipment: ["Household pistol", "Monomolecular cane-rapier"] }
    ]
  );

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Rogue Trader Entourage"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.children("costs").length, 0);
});



test("ANT-MAN Voidsmen-at-Arms remains blocked when ALN totals exceed the catalogue's four-model gear group", async () => {
  const sourceRoster = loadAntManList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Cosmomarins en armes"
  );
  assert.ok(sourceUnit);
  assert.equal(sourceUnit.points, 50);
  assert.equal(sourceUnit.models, 6);
  const sourceEquipmentCounts = Object.fromEntries(
    sourceUnit.equipmentItems.map(item => [item.name,item.count])
  );
  assert.equal(sourceEquipmentCounts["Fusil laser"],4);
  assert.equal(sourceEquipmentCounts["Canon rotor de Cosmomarin"],1);

  const parsed = {
    ...sourceRoster,
    title: "ANT-MAN Voidsmen-at-Arms catalogue boundary",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);
  assert.equal(report.catalogueUnitName, "Voidsmen-at-Arms");
  const catalogueIssue = report.issues.find(
    issue => issue.code === "catalogue_constraints_or_warnings"
  );
  assert.ok(catalogueIssue,"the ALN loadout must retain its catalogue constraint blocker");
  assert.ok(
    catalogueIssue.details.some(detail =>
      String(detail).includes("selections exceed the 4 models in Wargear 3")
    ),
    "the four-model Wargear 3 group must reject the source's incompatible gear totals"
  );
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
});

test("ANT-MAN Agents cards keep unresolved compositions and ambiguous gear outside ROSZ exports", async () => {
  const sourceRoster = loadAntManList();
  const candidates = [
    { sourceName: "Escouade Vigilant", expectedCode: "catalogue_constraints_or_warnings" },
    { sourceName: "Agents Inquisitoriaux", expectedCode: "ambiguous_equipment" },
    { sourceName: "Escouade Subductor", expectedCode: "catalogue_constraints_or_warnings" }
  ];
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();

  for (const candidate of candidates) {
    const sourceUnit = sourceRoster.units.find(unit => unit.name === candidate.sourceName);
    assert.ok(sourceUnit, candidate.sourceName + " source card is present");
    const parsed = {
      ...sourceRoster,
      title: candidate.sourceName + " catalogue boundary",
      units: [sourceUnit],
      points: sourceUnit.points
    };
    const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
      getSupportedFactions: () => supported,
      loadFactionCataloguePack: async name => {
        const loaded = packs[name];
        if (!loaded) throw new Error("Unexpected faction pack request: " + name);
        return loaded;
      },
      resolveAlnCatalogueUnits
    });

    assert.equal(resolution.ready, false, candidate.sourceName + " must remain blocked");
    assert.equal(resolution.reports.length, 1);
    const report = resolution.reports[0];
    assert.equal(report.matched, true);
    assert.equal(report.ready, false);
    assert.ok(
      report.issues.some(issue => issue.code === candidate.expectedCode),
      candidate.sourceName + " retains its measured catalogue blocker"
    );
    assert.equal(resolution.groups.length, 1);
    assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
  }
});



test("Davout Imperial Navy Breachers are recognized but blocked by duplicate Navis Armsman catalogue entries", async () => {
  const sourceRoster = loadDavoutList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Sapeurs de la Marine Impériale"
  );
  assert.ok(sourceUnit, "the ALN source must contain the Imperial Navy Breachers card");
  assert.equal(sourceUnit.points, 90);
  assert.equal(sourceUnit.models, 10);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));
  assert.deepEqual(
    sourceUnit.modelBreakdown.map(row => ({ name: row.name, count: row.count })),
    [
      { name: "Sergent d'armes Navis", count: 1 },
      { name: "Sapeurs de la Marine Impériale", count: 9 }
    ]
  );
  const sourceEquipmentCounts = Object.fromEntries(
    sourceUnit.equipmentItems.map(item => [item.name,item.count])
  );
  assert.equal(sourceEquipmentCounts["Fusil à pompe Navis"],5);
  assert.equal(sourceEquipmentCounts["Arme de corps à corps"],7);

  const parsed = {
    ...sourceRoster,
    title: "Davout Imperial Navy Breachers catalogue boundary",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);
  assert.equal(report.catalogueUnitName, "Imperial Navy Breachers");
  assert.deepEqual(
    report.models.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Navis Sergeant-at-Arms", count: 1 }]
  );
  const unresolved = report.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(unresolved, "the nine generic Navis Armsmen must remain unresolved");
  assert.ok(unresolved.details.some(detail =>
    detail.sourceName === "Sapeurs de la Marine Impériale" &&
    detail.count === 9 &&
    detail.reason === "no unique catalogue model match"
  ));
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Lucifer Inquisitor Greyfax card resolves and exports with its three verified weapons", async () => {
  const sourceRoster = loadLuciferAbitesList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Inquisitrice Greyfax"
  );
  assert.ok(sourceUnit, "the ALN source must contain the Inquisitor Greyfax card");
  assert.equal(sourceUnit.points, 65);
  assert.equal(sourceUnit.models, 1);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const parsed = {
    ...sourceRoster,
    title: "Lucifer Inquisitor Greyfax",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(
    resolution.ready,
    true,
    "Greyfax must resolve without losing her composite weapon selection: " +
      JSON.stringify(resolution.reports, null, 2)
  );
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.equal(report.catalogueUnitName, "Inquisitor Greyfax");
  assert.deepEqual(
    report.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Castigation", "Condemnor stake", "Master-crafted power sword"].sort()
  );

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Inquisitor Greyfax"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.children("costs").length, 0);
});


test("Lucifer Exaction Squad is recognized but blocked by its conflicting Arbites statline", async () => {
  const sourceRoster = loadLuciferAbitesList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Escouade d'Exaction"
  );
  assert.ok(sourceUnit, "the ALN source must contain the Exaction Squad card");
  assert.equal(sourceUnit.points, 80);
  assert.equal(sourceUnit.models, 12);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const parsed = {
    ...sourceRoster,
    title: "Lucifer Exaction Squad catalogue boundary",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);
  assert.equal(report.catalogueUnitName, "Exaction Squad");
  assert.deepEqual(
    report.models.map(model => ({ name: model.name, count: model.count })).sort((a,b) =>
      a.name.localeCompare(b.name)
    ),
    [
      { name: "Exaction Vigilant", count: 11 },
      { name: "Proctor-Exactant", count: 1 }
    ]
  );
  const constraints = report.issues.find(issue =>
    issue.code === "catalogue_constraints_or_warnings"
  );
  assert.ok(constraints, "the source's twelve models must be checked against catalogue composition");
  assert.ok(constraints.details.some(detail =>
    String(detail).includes("max 11 failed")
  ), "the pinned Exaction Squad composition must remain capped at eleven models");
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});

test("Davout Inquisitorial Chimera card resolves and exports its six verified equipment selections", async () => {
  const sourceRoster = loadDavoutList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Chimera Inquisitorial"
  );
  assert.ok(sourceUnit, "the ALN source must contain the Inquisitorial Chimera card");
  assert.equal(sourceUnit.points, 60);
  assert.equal(sourceUnit.models, 1);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const parsed = {
    ...sourceRoster,
    title: "Davout Inquisitorial Chimera",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(
    resolution.ready,
    true,
    "Inquisitorial Chimera must resolve its complete vehicle loadout: " +
      JSON.stringify(resolution.reports, null, 2)
  );
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.equal(report.catalogueUnitName, "Inquisitorial Chimera");
  assert.deepEqual(
    report.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Armoured tracks", "Heavy bolter", "Heavy flamer", "Heavy stubber", "Hunter-killer missile", "Lasgun array"].sort()
  );

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Inquisitorial Chimera"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.children("costs").length, 0);
});

test("Davout Imperial Rhino remains blocked by the incompatible Storm bolter profile", async () => {
  const sourceRoster = loadDavoutList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Rhino Impérial"
  );
  assert.ok(sourceUnit, "the ALN source must contain the Imperial Rhino card");
  assert.equal(sourceUnit.points, 65);
  assert.equal(sourceUnit.models, 1);
  const sourceStormBolter = sourceUnit.weapons.find(weapon =>
    weapon.name.toLowerCase() === "bolter storm"
  );
  assert.ok(sourceStormBolter);
  assert.equal(sourceStormBolter.S, "4");
  assert.equal(sourceStormBolter.AP, "0");
  const agentsLibraryXml = readFixture(
    AGENTS,
    "Imperium - Agents of the Imperium Library.cat"
  );
  const catalogueStormBolterStart = agentsLibraryXml.indexOf(
    '<profile name="Storm Bolter"'
  );
  assert.notEqual(catalogueStormBolterStart, -1);
  const catalogueStormBolterEnd = agentsLibraryXml.indexOf(
    "</profile>",
    catalogueStormBolterStart
  );
  const catalogueStormBolterProfile = agentsLibraryXml.slice(
    catalogueStormBolterStart,
    catalogueStormBolterEnd
  );
  assert.match(catalogueStormBolterProfile, /<characteristic name="S"[^>]*>5<\/characteristic>/);
  assert.match(catalogueStormBolterProfile, /<characteristic name="AP"[^>]*>-1<\/characteristic>/);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const parsed = {
    ...sourceRoster,
    title: "Davout Imperial Rhino catalogue boundary",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);
  assert.equal(report.catalogueUnitName, "Imperial Rhino");
  assert.deepEqual(
    report.models.map(model => ({ name: model.name, count: model.count })),
    [{ name: "Imperial Rhino", count: 1 }]
  );
  assert.ok(report.models[0].equipment.some(item => item.name === "Storm bolter"));
  const unmatched = report.issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(unmatched, "the source Storm bolter row must not be silently discarded");
  assert.deepEqual(unmatched.details, [{
    modelName: "Imperial Rhino",
    name: "Bolter Storm",
    reason: "no matching catalogue equipment option"
  }]);
  assert.equal(resolution.groups.length, 1);
  assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: parsed.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Davout Inquisitor Coteaz resolves at the catalogue's base 75-point cost", async () => {
  const sourceRoster = loadDavoutList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Inquisiteur Coteaz"
  );
  assert.ok(sourceUnit, "the ALN source must contain Inquisitor Coteaz");
  assert.equal(sourceUnit.points, 75);
  assert.equal(sourceUnit.models, 1);
  assert.deepEqual(
    sourceUnit.equipmentItems.map(item => item.name).sort(),
    ["Décharge Psychique", "Pistolet bolter", "Marteau tueur de Démons Némésis", "Psyber-aigle Glovodéen"].sort()
  );
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const parsed = {
    ...sourceRoster,
    title: "Davout Inquisitor Coteaz",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(
    resolution.ready,
    true,
    "Coteaz must resolve his complete composite Wargear 1 selection: " +
      JSON.stringify(resolution.reports, null, 2)
  );
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.equal(report.catalogueUnitName, "Inquisitor Coteaz");
  assert.deepEqual(
    report.models.flatMap(model => model.equipment.map(item => item.name)).sort(),
    ["Bolt pistol", "Glovodan Psyber-eagle", "Nemesis daemon hammer", "Psychic Blast"].sort()
  );

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Inquisitor Coteaz"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.children("costs").length, 0);
});


test("Morzath Sanctifiers resolve both distinct Missionary catalogue loadouts and export a complete ROSZ", async () => {
  const sourceRoster = loadMorzathRadicauxList();
  const sourceUnit = sourceRoster.units.find(unit =>
    unit.name === "Sanctificateurs"
  );
  assert.ok(sourceUnit, "the ALN source must contain the Sanctifiers card");
  assert.equal(sourceUnit.points, 100);
  assert.equal(sourceUnit.models, 9);
  assert.equal(sourceUnit.modelCompositionKnown, true);
  assert.deepEqual(
    sourceUnit.modelBreakdown.map(model => ({ name: model.name, count: model.count })).sort((a,b) => a.name.localeCompare(b.name)),
    [
      { name: "Assassin du Culte de la Mort", count: 1 },
      { name: "Miraculiste", count: 1 },
      { name: "Missionnaire - Fusil à plasma", count: 1 },
      { name: "Missionnaire - Lance-flammes", count: 1 },
      { name: "Salvationniste", count: 1 },
      { name: "Sanctificateurs", count: 4 }
    ].sort((a,b) => a.name.localeCompare(b.name))
  );
  assert.equal(sourceUnit.modelEquipment.length, 5);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const parsed = {
    ...sourceRoster,
    title: "Morzath Sanctifiers catalogue validation",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });

  assert.equal(resolution.ready, true);
  assert.equal(resolution.reports.length, 1);
  const report = resolution.reports[0];
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.matched, true);
  assert.equal(report.ready, true);
  assert.equal(report.catalogueUnitName, "Sanctifiers");
  assert.equal(report.models.filter(model => model.name === "Missionary").length, 2);
  assert.deepEqual(
    report.models.filter(model => model.name === "Missionary").map(model => model.count).sort(),
    [1,1]
  );
  assert.equal(report.models.find(model => model.name === "Sanctifier")?.count, 4);
  const selectedEquipment = report.models.flatMap(model =>
    model.equipment.map(item => item.name)
  );
  for (const name of [
    "Death Cult blades",
    "Burning hands",
    "Holy fire",
    "Plasma gun",
    "Ministorum flamer",
    "Sanctifier melee weapon",
    "Salvationist Medikit",
    "Ministorum hand flamer"
  ]) {
    assert.ok(selectedEquipment.includes(name), "the resolved loadout must include " + name);
  }

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Sanctifiers"
  );
  assert.equal(selection.length, 1);
  assert.equal(selection.children("costs").length, 0);
  assert.equal(selection.find('selection[name="Missionary"]').length, 2);
  assert.equal(selection.find('selection[name="Sanctifier"]').length, 1);
});


test("Davout allied Sisters and Grey Knights cards route to their exact Agents catalogue entries without forcing a cost match", async () => {
  const sourceRoster = loadDavoutList();
  const candidates = [
    {
      sourceName: "Escouade de Soeurs de Bataille",
      points: 100,
      models: 10,
      catalogueName: "Sisters of Battle Squad",
      routingMethod: "unit_keyword"
    },
    {
      sourceName: "Escouade de Terminators des Grey Knights",
      points: 180,
      models: 5,
      catalogueName: "Grey Knights Terminator Squad",
      routingMethod: "catalogue_signature"
    }
  ];
  const supported = getSupportedFactions().filter(
    faction => faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();

  for (const candidate of candidates) {
    const sourceUnit = sourceRoster.units.find(unit =>
      unit.name === candidate.sourceName
    );
    assert.ok(sourceUnit, "the ALN source must contain " + candidate.sourceName);
    assert.equal(sourceUnit.points, candidate.points);
    assert.equal(sourceUnit.models, candidate.models);
    const parsed = {
      ...sourceRoster,
      title: "Davout Agents boundary: " + candidate.sourceName,
      units: [sourceUnit],
      points: sourceUnit.points
    };
    const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
      getSupportedFactions: () => supported,
      loadFactionCataloguePack: async name => {
        const loaded = packs[name];
        if (!loaded) throw new Error("Unexpected faction pack request: " + name);
        return loaded;
      },
      resolveAlnCatalogueUnits
    });

    assert.equal(resolution.reports.length, 1);
    const report = resolution.reports[0];
    assert.equal(report.factionId, "agents-of-the-imperium", JSON.stringify(report, null, 2));
    assert.equal(report.routingMethod, candidate.routingMethod, JSON.stringify(report, null, 2));
    const unmatched = report.issues.find(issue => issue.code === "unmatched_equipment");
    assert.ok(unmatched, "source-only wargear must remain an explicit blocker");
    if (candidate.sourceName === "Escouade de Soeurs de Bataille") {
      assert.deepEqual(unmatched.details, [
        {
          modelName: "Sister Superior",
          name: "Arme de corps à corps",
          reason: "no matching catalogue equipment option"
        },
        {
          name: "Arme de corps à corps",
          count: 1,
          reason: "no matching catalogue model equipment option"
        }
      ]);
    } else {
      assert.deepEqual(
        unmatched.details.map(({ name, count, reason }) => ({ name, count, reason })),
        [
          {
            name: "Bolter Storm",
            count: 4,
            reason: "no matching catalogue model equipment option"
          },
          {
            name: "Bannière de Doyen",
            count: 1,
            reason: "no matching catalogue model equipment option"
          }
        ]
      );
      const sourceStormBolter = sourceUnit.weapons.find(weapon =>
        weapon.name.toLowerCase() === "bolter storm"
      );
      assert.ok(sourceStormBolter);
      assert.equal(sourceStormBolter.S, "4");
      assert.equal(sourceStormBolter.AP, "0");
      const agentsLibraryXml = readFixture(
        AGENTS,
        "Imperium - Agents of the Imperium Library.cat"
      );
      const catalogueStormBolterStart = agentsLibraryXml.indexOf(
        '<profile name="Storm Bolter"'
      );
      assert.notEqual(catalogueStormBolterStart, -1);
      const catalogueStormBolterEnd = agentsLibraryXml.indexOf(
        "</profile>",
        catalogueStormBolterStart
      );
      const catalogueStormBolterProfile = agentsLibraryXml.slice(
        catalogueStormBolterStart,
        catalogueStormBolterEnd
      );
      assert.match(catalogueStormBolterProfile, /<characteristic name="S"[^>]*>5<\/characteristic>/);
      assert.match(catalogueStormBolterProfile, /<characteristic name="AP"[^>]*>-1<\/characteristic>/);
      assert.match(
        agentsLibraryXml,
        /<selectionEntry name="Ancient's banner, Storm bolter"/,
        "the Ancient's banner is only available as a composite that also selects a Storm bolter"
      );
    }
    assert.equal(report.matched, true, JSON.stringify(report, null, 2));
    assert.equal(report.catalogueUnitName, candidate.catalogueName, JSON.stringify(report, null, 2));
    assert.equal(report.ready, false, JSON.stringify(report, null, 2));
    assert.equal(resolution.groups.length, 1);
    assert.equal(resolution.groups[0].resolution.resolvedUnits.length, 0);
    await assert.rejects(
      () => buildResolvedRosterArchiveFromResolution({
        resolution,
        title: parsed.title
      }),
      /Impossible de créer un ROSZ complet/
    );
  }
});


test("Sius Corvus Blackstar card routes to Agents and exposes exact catalogue wargear resolution", async () => {
  const parsed = loadSiusSilenceList();
  const sourceUnit = parsed.units.find(unit => unit.name.trim() === "Corvus Blackstar");
  assert.ok(sourceUnit);
  assert.equal(sourceUnit.points, 180);
  assert.equal(sourceUnit.models, 1);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));
  assert.deepEqual(
    sourceUnit.equipmentItems.map(item => item.name).sort(),
    [
      "Canon d'assaut jumelé",
      "Lance-roquettes Blackstar",
      "Lance-Missiles Stormstrike",
      "Coque blindée"
    ].sort()
  );

  const isolated = {
    ...parsed,
    title: "Sius Corvus Blackstar card",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const packs = makePacks();
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "agents-of-the-imperium"
  );
  const resolution = await resolveAlnMultiFactionCatalogueUnits(isolated, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
  const report = resolution.reports.find(item => item.unit === "Corvus Blackstar");
  assert.ok(report);
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.matched, true);
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.ready, false);

  const unmatched = report.issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(unmatched);
  assert.deepEqual(
    unmatched.details.map(({ name, reason }) => ({ name, reason })),
    [
      {
        name: "Canon d'assaut jumelé",
        reason: "no matching catalogue equipment option"
      },
      {
        name: "Lance-roquettes Blackstar",
        reason: "no matching catalogue equipment option"
      }
    ]
  );

  const ambiguous = report.issues.find(issue => issue.code === "ambiguous_equipment");
  assert.ok(ambiguous);
  assert.deepEqual(
    ambiguous.details.map(({ sourceName, reason }) => ({ sourceName, reason })),
    [{
      sourceName: "Stormstrike missile launcher",
      reason: "the selected composite child quantity cannot determine an exact parent-selection count"
    }]
  );

  const constraints = report.issues.find(issue =>
    issue.code === "catalogue_constraints_or_warnings"
  );
  assert.ok(constraints);
  assert.ok(constraints.details.some(detail =>
    detail.includes("Catalogue equipment constraint min 1 failed for Wargear 3")
  ));
  assert.equal(resolution.ready, false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: isolated.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Lolo Deathwatch Kill Team card is routed and its mixed model loadout is inspected", async () => {
  const parsed = loadLoloTestPointsList();
  const sourceUnit = parsed.units.find(unit =>
    unit.name.trim() === "Kill Team de la Deathwatch"
  );
  assert.ok(sourceUnit);
  assert.equal(sourceUnit.points, 220);
  assert.equal(sourceUnit.models, 10);
  assert.ok(sourceUnit.factionKeywords.some(value =>
    value.toLowerCase() === "agents de l'imperium"
  ));

  const isolated = {
    ...parsed,
    title: "Lolo Deathwatch Kill Team card",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const packs = makePacks();
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "agents-of-the-imperium"
  );
  const resolution = await resolveAlnMultiFactionCatalogueUnits(isolated, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
  const report = resolution.reports.find(item =>
    item.unit === "Kill Team de la Deathwatch"
  );
  assert.ok(report);
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.matched, true);
  assert.equal(report.routingMethod, "unit_keyword");
  assert.equal(report.ready, false);
  assert.deepEqual(
    sourceUnit.modelBreakdown.map(({ name, count, stats }) => ({
      name,
      count,
      toughness: stats.T
    })),
    [
      { name: "Kill Team de la Deathwatch", count: 9, toughness: "5" },
      { name: "Sergent du Guet", count: 1, toughness: "4" }
    ]
  );
  assert.deepEqual(sourceUnit.modelEquipment, [{
    modelName: "Sergent du Guet",
    equipment: "Arme combinée, Lame de Xenophase",
    items: [
      { name: "Arme combinée", count: 1 },
      { name: "Lame de Xenophase", count: 1 }
    ]
  }]);

  const unresolved = report.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(unresolved);
  assert.equal(unresolved.details.length, 1);
  assert.equal(unresolved.details[0].sourceName, "Sergent du Guet");
  assert.equal(unresolved.details[0].count, 1);
  assert.equal(
    unresolved.details[0].reason,
    "ALN model profile conflicts with the exact catalogue model profile"
  );
  assert.equal(unresolved.details[0].catalogueModel, "Watch Sergeant");
  assert.equal(unresolved.details[0].sourceStats.T, "4");
  assert.equal(unresolved.details[0].catalogueStats.T, "5");

  const unmatched = report.issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(unmatched);
  assert.deepEqual(
    unmatched.details.map(detail => detail.equipment || detail.name),
    [
      "Arme combinée, Lame de Xenophase",
      "Bolter",
      "Canon Frag",
      "Fusil à pompe Deathwatch"
    ]
  );

  const ambiguous = report.issues.find(issue => issue.code === "ambiguous_equipment");
  assert.ok(ambiguous);
  assert.deepEqual(
    ambiguous.details.map(detail => detail.sourceName),
    ["Arme énergétique", "Couteaux et poings"]
  );

  assert.equal(resolution.ready, false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: isolated.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Gnoblare five-model Deathwatch Kill Team confirms the same Watch Sergeant profile conflict", async () => {
  const parsed = loadDeathwatchList();
  const sourceUnit = parsed.units.find(unit =>
    unit.name.trim() === "Kill Team de la Deathwatch" && unit.models === 5
  );
  assert.ok(sourceUnit);
  assert.equal(sourceUnit.points, 115);
  assert.deepEqual(
    sourceUnit.modelBreakdown.map(({ name, count, stats }) => ({
      name,
      count,
      toughness: stats.T
    })),
    [
      { name: "Kill Team de la Deathwatch", count: 4, toughness: "5" },
      { name: "Sergent du Guet", count: 1, toughness: "4" }
    ]
  );
  assert.deepEqual(
    sourceUnit.equipmentItems.map(({ name, count }) => ({ name, count })),
    [
      { name: "Bolter", count: 4 },
      { name: "Arme énergétique", count: 4 }
    ]
  );

  const isolated = {
    ...parsed,
    title: "Gnoblare five-model Deathwatch Kill Team",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const packs = makePacks();
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "agents-of-the-imperium"
  );
  const resolution = await resolveAlnMultiFactionCatalogueUnits(isolated, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
  const report = resolution.reports.find(item =>
    item.unit === "Kill Team de la Deathwatch"
  );
  assert.ok(report);
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);

  const unresolved = report.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(unresolved);
  assert.equal(unresolved.details.length, 1);
  assert.equal(unresolved.details[0].reason,
    "ALN model profile conflicts with the exact catalogue model profile");
  assert.equal(unresolved.details[0].sourceStats.T, "4");
  assert.equal(unresolved.details[0].catalogueStats.T, "5");

  assert.equal(resolution.ready, false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: isolated.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Hardal repeated Aquila Kill Teams route to Agents and expose catalogue composition and points differences", async () => {
  const parsed = loadHardalDeathwatchList();
  const sourceUnits = parsed.units.filter(unit =>
    unit.name.trim() === "Kill Team Aquila"
  );
  assert.equal(sourceUnits.length, 2);
  assert.ok(sourceUnits.every(unit => unit.points === 200 && unit.models === 10));
  const sourceUnit = sourceUnits[0];
  assert.deepEqual(
    sourceUnit.modelBreakdown.map(({ name, count, stats }) => ({
      name,
      count,
      toughness: stats.T,
      wounds: stats.W
    })),
    [
      { name: "Vétéran de la Deathwatch", count: 7, toughness: "4", wounds: "2" },
      { name: "Sergent de Kill Team", count: 1, toughness: "4", wounds: "2" },
      { name: "Vétéran Gravis", count: 2, toughness: "6", wounds: "3" }
    ]
  );
  assert.deepEqual(
    sourceUnit.modelEquipment.map(({ modelName, modelCount, items }) => ({
      modelName,
      modelCount,
      items: items.map(({ name, count }) => ({ name, count }))
    })),
    [
      {
        modelName: "Sergent de Kill Team",
        modelCount: 1,
        items: [
          { name: "Pistolet à plasma", count: 1 },
          { name: "Arme énergétique", count: 1 }
        ]
      },
      {
        modelName: "Vétéran Gravis",
        modelCount: 2,
        items: [
          { name: "Pistolet bolter", count: 2 },
          { name: "Canon Frag", count: 2 },
          { name: "Arme de corps à corps", count: 2 }
        ]
      }
    ]
  );

  const isolated = {
    ...parsed,
    title: "Hardal Aquila Kill Team diagnostic",
    units: [sourceUnit],
    points: sourceUnit.points
  };
  const packs = makePacks();
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "agents-of-the-imperium"
  );
  const resolution = await resolveAlnMultiFactionCatalogueUnits(isolated, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
  const report = resolution.reports.find(item =>
    item.unit === "Kill Team Aquila"
  );
  assert.ok(report);
  assert.equal(report.factionId, "agents-of-the-imperium");
  assert.equal(report.matched, true);
  assert.equal(report.ready, false);
  assert.equal(report.catalogueUnitName, "Aquila Kill Team");
  const unresolved = report.issues.find(issue => issue.code === "unresolved_models");
  assert.ok(unresolved);
  assert.deepEqual(
    unresolved.details.map(({ sourceName, count, reason, catalogueModel }) => ({
      sourceName, count, reason, catalogueModel
    })).sort((a,b) => a.sourceName.localeCompare(b.sourceName)),
    [
      {
        sourceName: "Sergent de Kill Team",
        count: 1,
        reason: "ALN model profile conflicts with the exact catalogue model profile",
        catalogueModel: "Kill Team Sergeant"
      },
      {
        sourceName: "Deathwatch Veteran with Deathwatch Marksman Bolt Carbine, Special-issue Bolt Pistol and Knives and Fists",
        count: 2,
        reason: "ALN model profile conflicts with the exact catalogue model profile",
        catalogueModel: "Deathwatch Veteran with Deathwatch Marksman Bolt Carbine, Special-issue Bolt Pistol and Knives and Fists"
      },
      {
        sourceName: "Deathwatch Veteran with Heavy Thunder Hammer and Bolt Pistol",
        count: 2,
        reason: "ALN model profile conflicts with the exact catalogue model profile",
        catalogueModel: "Deathwatch Veteran with Heavy Thunder Hammer and Bolt Pistol"
      },
      {
        sourceName: "Deathwatch Veteran with Stalker Bolt Rifle, Bolt Pistol and Knives and Fists",
        count: 2,
        reason: "ALN model profile conflicts with the exact catalogue model profile",
        catalogueModel: "Deathwatch Veteran with Stalker Bolt Rifle, Bolt Pistol and Knives and Fists"
      },
      {
        sourceName: "Deathwatch Veteran with Xenophase Blade and Special-issue Bolt Pistol",
        count: 1,
        reason: "ALN model profile conflicts with the exact catalogue model profile",
        catalogueModel: "Deathwatch Veteran with Xenophase Blade and Special-issue Bolt Pistol"
      }
    ].sort((a,b) => a.sourceName.localeCompare(b.sourceName))
  );
  assert.ok(
    !unresolved.details.some(detail => detail.sourceName === "Vétéran Gravis"),
    "the two Gravis Veterans must resolve to their exact catalogue model"
  );
  const gravis = report.models.find(model => model.name === "Gravis Veteran");
  assert.ok(gravis);
  assert.equal(gravis.count, 2);
  const unmatched = report.issues.find(issue => issue.code === "unmatched_equipment");
  assert.ok(unmatched);
  for (const sourceName of ["Pistolet bolter", "Canon Frag", "Arme de corps à corps"]) {
    assert.ok(
      unmatched.details.some(detail =>
        detail.modelName === "Gravis Veteran" && detail.name === sourceName
      ),
      sourceName + " must remain blocked because its ALN profile conflicts with the pinned catalogue"
    );
  }
  assert.equal(resolution.ready, false);
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      title: isolated.title
    }),
    /Impossible de créer un ROSZ complet/
  );
});


test("Hardal Rogue Trader and Inquisitor enhancements resolve as exact Agents ROSZ selections", async () => {
  const sourceRoster = loadHardalDeathwatchList();
  const sourceUnits = [
    sourceRoster.units.find(unit => unit.name.trim() === "Entourage de Libre Marchand"),
    sourceRoster.units.find(unit => unit.name.trim() === "Inquisiteur")
  ];
  assert.ok(sourceUnits.every(Boolean));
  assert.equal(sourceUnits[0].modelCompositionKnown, true);
  assert.deepEqual(
    sourceUnits[0].modelBreakdown.map(model => [model.name, model.count]).sort((a,b) => a[0].localeCompare(b[0])),
    [
      ["Adepte Réjuvénat", 1],
      ["Assassin du Culte de la Mort", 1],
      ["Lectro-Maestro", 1],
      ["Libre-Marchand", 1]
    ].sort((a,b) => a[0].localeCompare(b[0]))
  );
  assert.equal(sourceUnits[0].enhancements[0], "[Classis Imperialis] Maître de Flotte");
  assert.deepEqual(
    sourceUnits.map(unit => ({
      name: unit.name,
      points: unit.points,
      models: unit.models,
      enhancements: unit.enhancements
    })),
    [
      {
        name: "Entourage de Libre Marchand",
        points: 95,
        models: 4,
        enhancements: ["[Classis Imperialis] Maître de Flotte"]
      },
      {
        name: "Inquisiteur",
        points: 70,
        models: 1,
        enhancements: ["[Classis Imperialis] Opération Clandestine"]
      }
    ]
  );
  const parsed = {
    ...sourceRoster,
    title: "Hardal Agents enhancement regression",
    units: sourceUnits,
    points: sourceUnits.reduce((sum,unit) => sum + unit.points,0)
  };
  const supported = getSupportedFactions().filter(faction =>
    faction.id === "agents-of-the-imperium"
  );
  const packs = makePacks();
  const resolution = await resolveAlnMultiFactionCatalogueUnits(parsed, {}, {
    getSupportedFactions: () => supported,
    loadFactionCataloguePack: async name => {
      const loaded = packs[name];
      if (!loaded) throw new Error("Unexpected faction pack request: " + name);
      return loaded;
    },
    resolveAlnCatalogueUnits
  });
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 2);
  const expected = [
    { name: "Entourage de Libre Marchand", catalogueName: "Rogue Trader Entourage", points: 95, enhancement: "Fleetmaster" },
    { name: "Inquisiteur", catalogueName: "Inquisitor", points: 70, enhancement: "Clandestine Operation" }
  ];
  for (const card of expected) {
    const report = resolution.reports.find(item => item.unit === card.name);
    assert.ok(report);
    assert.equal(report.factionId, "agents-of-the-imperium");
    assert.equal(report.routingMethod, "unit_keyword");
    assert.equal(report.ready, true);
    assert.equal(report.catalogueUnitName, card.catalogueName);
    assert.equal(report.enhancements.importedAsCatalogueSelections, 1);
    assert.deepEqual(report.enhancements.preservedAsNotes, []);
  }

  const archive = await buildResolvedRosterArchiveFromResolution({
    resolution,
    title: parsed.title
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  const xml = await files[0].async("string");
  const $ = cheerio.load(xml, { xmlMode: true });
  assert.equal($("roster > costs").length, 0);
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  for (const card of expected) {
    const selection = force.children("selections").children("selection").filter((_, item) =>
      $(item).attr("name") === card.catalogueName
    );
    assert.equal(selection.length, 1);
    assert.equal(selection.children("costs").length, 0);
  }
  assert.ok(xml.includes("Fleetmaster"));
  assert.ok(xml.includes("Clandestine Operation"));
});
