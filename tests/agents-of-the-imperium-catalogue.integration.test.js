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

function makePacks() {
  const agentsLibrary = readFixture(
    GREY_KNIGHTS,
    "Imperium - Agents of the Imperium library subset.cat"
  );
  return {
    "Grey Knights": {
      pack: loadPack(
        readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
        agentsLibrary
      ),
      summary: { catalogue: { name: "Imperium - Grey Knights" } }
    },
    "Agents of the Imperium": {
      pack: loadPack(
        readFixture(AGENTS, "Imperium - Agents of the Imperium.cat"),
        agentsLibrary
      ),
      summary: { catalogue: { name: "Imperium - Agents of the Imperium" } }
    }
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
  const rosterForces = $("roster > forces > force");
  const agentForce = rosterForces.filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  assert.equal(agentForce.attr("catalogueRevision"), "10602");
  const agentSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Eversor Assassin");
  assert.equal(agentSelection.length, 1);
  assert.equal(
    Number(agentSelection.children("costs").children("cost").attr("value")),
    110
  );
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
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const agentSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Callidus Assassin");
  assert.equal(agentSelection.length, 1);
  assert.equal(
    Number(agentSelection.children("costs").children("cost").attr("value")),
    100
  );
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
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const draxusSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Inquisitor Draxus");
  assert.equal(draxusSelection.length, 1);
  assert.equal(
    Number(draxusSelection.children("costs").children("cost").attr("value")),
    75
  );
});

test("DreamIsCollapsing Sororitas list resolves Vindicare against the Agents catalogue", async () => {
  const sourceRoster = loadVindicareList();
  const vindicareSource = sourceRoster.units.find(unit => unit.name === "Assassin Vindicare");
  assert.ok(vindicareSource);
  assert.equal(vindicareSource.points, 110);
  assert.equal(vindicareSource.models, 1);
  assert.ok(vindicareSource.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium"));
  assert.deepEqual(vindicareSource.equipmentItems.map(item => item.name).sort(), [
    "Couteau de combat de Vindicare", "Fusil Exitus", "Pistolet Exitus"
  ].sort());

  const parsed = { ...sourceRoster, title: "Vindicare card compatibility", units: [vindicareSource], points: vindicareSource.points };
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
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const selection = agentForce.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Vindicare Assassin"
  );
  assert.equal(selection.length, 1);
  assert.equal(Number(selection.children("costs").children("cost").attr("value")), 110);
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
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selections = forces.children("selections").children("selection");
  assert.equal(selections.length, 4);
  for (const expected of Object.values(expectedCards)) {
    const selection = selections.filter((_, item) => $(item).attr("name") === expected.catalogueName);
    assert.equal(selection.length, 1);
    assert.equal(Number(selection.children("costs").children("cost").attr("value")), expected.points);
  }
});

test("Gnoblare Deathwatch list resolves Inquisitor Kroyle against the Agents catalogue", async () => {
  const sourceRoster = loadKroyleList();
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
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Inquisitor Kroyle"
  );
  assert.equal(selection.length, 1);
  assert.equal(Number(selection.children("costs").children("cost").attr("value")), 100);
});

  return extractAlnListJson(
    readFixture(FIXTURES, "aln-deathwatch-gnoblare-kroyle.html")
  );
}
function loadAmaguedonList() {
  return extractAlnListJson(
    readFixture(FIXTURES, "aln-agents-zitrus-amaguedon.html")
  );
}

function makePacks() {
  const agentsLibrary = readFixture(
    GREY_KNIGHTS,
    "Imperium - Agents of the Imperium library subset.cat"
  );
  return {
    "Grey Knights": {
      pack: loadPack(
        readFixture(GREY_KNIGHTS, "Imperium - Grey Knights.cat"),
        agentsLibrary
      ),
      summary: { catalogue: { name: "Imperium - Grey Knights" } }
    },
    "Agents of the Imperium": {
      pack: loadPack(
        readFixture(AGENTS, "Imperium - Agents of the Imperium.cat"),
        agentsLibrary
      ),
      summary: { catalogue: { name: "Imperium - Agents of the Imperium" } }
    }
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
  const rosterForces = $("roster > forces > force");
  const agentForce = rosterForces.filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  assert.equal(agentForce.attr("catalogueRevision"), "10602");
  const agentSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Eversor Assassin");
  assert.equal(agentSelection.length, 1);
  assert.equal(
    Number(agentSelection.children("costs").children("cost").attr("value")),
    110
  );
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
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const agentSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Callidus Assassin");
  assert.equal(agentSelection.length, 1);
  assert.equal(
    Number(agentSelection.children("costs").children("cost").attr("value")),
    100
  );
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
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const draxusSelection = agentForce.children("selections").children("selection")
    .filter((_, selection) => $(selection).attr("name") === "Inquisitor Draxus");
  assert.equal(draxusSelection.length, 1);
  assert.equal(
    Number(draxusSelection.children("costs").children("cost").attr("value")),
    75
  );
});

test("DreamIsCollapsing Sororitas list resolves Vindicare against the Agents catalogue", async () => {
  const sourceRoster = loadVindicareList();
  const vindicareSource = sourceRoster.units.find(unit => unit.name === "Assassin Vindicare");
  assert.ok(vindicareSource);
  assert.equal(vindicareSource.points, 110);
  assert.equal(vindicareSource.models, 1);
  assert.ok(vindicareSource.factionKeywords.some(value => value.toLowerCase() === "agents de l'imperium"));
  assert.deepEqual(vindicareSource.equipmentItems.map(item => item.name).sort(), [
    "Couteau de combat de Vindicare", "Fusil Exitus", "Pistolet Exitus"
  ].sort());

  const parsed = { ...sourceRoster, title: "Vindicare card compatibility", units: [vindicareSource], points: vindicareSource.points };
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
  const agentForce = $("roster > forces > force").filter((_, force) =>
    $(force).attr("catalogueId") === "b00-cd86-4b4c-97ba"
  );
  assert.equal(agentForce.length, 1);
  const selection = agentForce.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Vindicare Assassin"
  );
  assert.equal(selection.length, 1);
  assert.equal(Number(selection.children("costs").children("cost").attr("value")), 110);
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
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selections = forces.children("selections").children("selection");
  assert.equal(selections.length, 4);
  for (const expected of Object.values(expectedCards)) {
    const selection = selections.filter((_, item) => $(item).attr("name") === expected.catalogueName);
    assert.equal(selection.length, 1);
    assert.equal(Number(selection.children("costs").children("cost").attr("value")), expected.points);
  }
});

test("Gnoblare Deathwatch list resolves Inquisitor Kroyle against the Agents catalogue", async () => {
  const sourceRoster = loadKroyleList();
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
  const force = $("roster > forces > force");
  assert.equal(force.length, 1);
  assert.equal(force.attr("catalogueId"), "b00-cd86-4b4c-97ba");
  const selection = force.children("selections").children("selection").filter((_, item) =>
    $(item).attr("name") === "Inquisitor Kroyle"
  );
  assert.equal(selection.length, 1);
  assert.equal(Number(selection.children("costs").children("cost").attr("value")), 100);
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
