const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { buildCatalogueEntryIndex } = require("../catalogue-resolver");
const { extractAlnListJson } = require("../converter");
const JSZip = require("jszip");
const cheerio = require("cheerio");
const {
  buildResolvedRosterArchive,
  buildResolvedRosterArchiveFromResolution
} = require("../catalogue-roster-xml");

const FIXTURES = path.join(__dirname, "fixtures");
const AELDARI = path.join(FIXTURES, "aeldari-11e");

function readFixture(folder, name) {
  return fs.readFileSync(path.join(folder, name), "utf8");
}

function makeAeldariPack() {
  return parseCataloguePack({
    rootXml: readFixture(AELDARI, "Aeldari - Craftworlds.cat"),
    libraryXmls: [
      readFixture(AELDARI, "Aeldari - Aeldari Library.cat")
    ],
    gameSystemXml: readFixture(AELDARI, "Warhammer 40,000.gst")
  });
}

test("public Aeldari ALN roster parses and resolves against the pinned Craftworlds catalogue", () => {
  const parsed = extractAlnListJson(readFixture(FIXTURES, "aln-aeldari-2000pt-v11.html"));
  const pack = makeAeldariPack();

  assert.equal(parsed.units.length, 17);
  assert.ok(parsed.units.every(unit => unit.factionKeywords.includes("Asuryani")));
  assert.equal(pack.rootCatalogue.name, "Xenos - Aeldari");

  const result = resolveAlnCatalogueUnits({ units: parsed.units }, pack);
  assert.equal(result.reports.length, parsed.units.length);

  assert.equal(parsed.points, 1915);
  assert.equal(result.reports.filter(report => report.ready).length, 14);

  const blocked = result.reports.filter(report => !report.ready);
  assert.deepEqual(
    blocked.map(report => report.unit).sort(),
    ["Coureurs Mirages", "Spirite", "Spirite"].sort()
  );

  const spiritseers = result.reports.filter(report => report.unit === "Spirite");
  assert.equal(spiritseers.length, 2);
  assert.ok(spiritseers.every(report =>
    report.issues.some(issue =>
      issue.code === "unmatched_equipment" &&
      issue.details.some(detail => detail.modelName === "Spiritseer" && detail.name === "Pistolet shuriken")
    )
  ), "The Spiritseer shuriken pistol profile conflict must remain blocked.");

  const spiritseerWithStave = parsed.units.find(unit =>
    unit.enhancements.includes("[Conclave Spectral] Sceptre de Kurnos")
  );
  const spiritseerWithRune = parsed.units.find(unit =>
    unit.enhancements.includes("[Conclave Spectral] Rune de Brumes")
  );
  assert.ok(spiritseerWithStave && spiritseerWithRune);
  const staveReport = result.reports[parsed.units.indexOf(spiritseerWithStave)];
  const runeReport = result.reports[parsed.units.indexOf(spiritseerWithRune)];
  assert.ok(staveReport && runeReport);
  assert.ok(
    !staveReport.issues.some(issue => issue.code === "unmatched_enhancement"),
    "Sceptre de Kurnos must resolve through the Spiritseer-only Stave of Kurnous selection."
  );
  assert.ok(
    runeReport.issues.some(issue => issue.code === "unmatched_enhancement"),
    "Rune de Brumes must remain unresolved because its nearest catalogue candidate is Shadowseer-only and from another detachment."
  );

  const spiritseerSource = parsed.units.find(unit => unit.name === "Spirite");
  const sourceShurikenPistol = spiritseerSource.weapons.find(weapon =>
    weapon.name === "Pistolet shuriken"
  );
  assert.ok(sourceShurikenPistol);
  assert.deepEqual(
    {
      A: sourceShurikenPistol.A,
      BSWS: sourceShurikenPistol.BSWS,
      S: sourceShurikenPistol.S,
      AP: sourceShurikenPistol.AP,
      D: sourceShurikenPistol.D
    },
    { A:"1", BSWS:"3+", S:"4", AP:"-1", D:"1" }
  );

  const catalogueIndex = buildCatalogueEntryIndex([
    pack.rootCatalogue,
    ...(pack.catalogues || [])
  ]);
  const spiritseerModel = catalogueIndex.get("e53b-7d09-eb7c-c6c7");
  assert.equal(spiritseerModel?.name,"Spiritseer");
  const spiritseerWargear = spiritseerModel.selectionEntryGroups.find(group =>
    group.name === "Wargear 1"
  );
  assert.ok(spiritseerWargear);
  assert.equal(spiritseerWargear.selectionEntries.length,1);
  const pairedWargearOption = spiritseerWargear.selectionEntries.find(entry =>
    entry.name === "Shuriken pistol, Witch staff"
  );
  assert.ok(pairedWargearOption);
  assert.deepEqual(
    pairedWargearOption.entryLinks.map(link => link.name).sort(),
    ["Shuriken pistol","Witch staff"]
  );
  const pistolLink = pairedWargearOption.entryLinks.find(link =>
    link.name === "Shuriken pistol"
  );
  assert.ok(pistolLink);
  const cataloguePistol = catalogueIndex.get(pistolLink.targetId);
  const cataloguePistolProfile = cataloguePistol.profiles.find(profile =>
    profile.name === "Shuriken pistol" && profile.typeName === "Ranged Weapons"
  );
  assert.ok(cataloguePistolProfile);
  assert.deepEqual(
    {
      A: cataloguePistolProfile.characteristics.A,
      BS: cataloguePistolProfile.characteristics.BS,
      S: cataloguePistolProfile.characteristics.S,
      AP: cataloguePistolProfile.characteristics.AP,
      D: cataloguePistolProfile.characteristics.D
    },
    { A:"1", BS:"2+", S:"4", AP:"-1", D:"1" }
  );
  assert.equal(sourceShurikenPistol.A,cataloguePistolProfile.characteristics.A);
  assert.notEqual(sourceShurikenPistol.BSWS,cataloguePistolProfile.characteristics.BS);
  assert.equal(sourceShurikenPistol.S,cataloguePistolProfile.characteristics.S);
  assert.equal(sourceShurikenPistol.AP,cataloguePistolProfile.characteristics.AP);
  assert.equal(sourceShurikenPistol.D,cataloguePistolProfile.characteristics.D);

  const guardians = result.reports.find(report => report.unit === "Gardiens Défenseurs");
  assert.ok(guardians && guardians.ready);
  const guardianInfantry = guardians.models.find(model => model.name === "Guardian Defender");
  const guardianPlatform = guardians.models.find(model => model.name === "Heavy Weapon Platform");
  assert.equal(guardianInfantry?.count, 10);
  assert.equal(guardianPlatform?.count, 1);
  assert.ok(guardianInfantry.equipment.some(item =>
    item.name === "Close combat weapon" && item.count === 10
  ));
  assert.ok(!guardianPlatform.equipment.some(item =>
    item.name === "Close combat weapon" && item.count === 10
  ), "The ten infantry melee weapons must not be copied onto the separate platform model.");

  const spiders = result.reports.find(report => report.unit === "Araignées Spectrales");
  assert.ok(spiders && spiders.ready, "The Aspect Shrine Token is a selectable Warp Spiders unit option. Issues: " + JSON.stringify(spiders?.issues || []));
  const sourceSpiders = parsed.units.find(unit => unit.name === "Araignées Spectrales");
  assert.ok(sourceSpiders);
  assert.equal(
    sourceSpiders.equipmentItems.find(item => item.name === "Pion de Temple Aspect")?.count,
    1
  );
  const warpSpidersUnit = catalogueIndex.get("57ec-47a8-a59a-6a46");
  assert.equal(warpSpidersUnit?.name,"Warp Spiders");
  const spiderTokenGroup = warpSpidersUnit.selectionEntryGroups.find(group =>
    group.name === "Wargear 3"
  );
  assert.ok(spiderTokenGroup);
  assert.deepEqual(
    spiderTokenGroup.selectionEntries.map(entry => entry.name),
    ["None","Aspect Shrine Token"]
  );
  assert.equal(
    spiderTokenGroup.constraints.find(constraint => constraint.type === "min")?.value,
    2
  );
  assert.equal(
    spiderTokenGroup.constraints.find(constraint => constraint.type === "max")?.value,
    2
  );
  const aspectTokenOption = spiderTokenGroup.selectionEntries.find(entry =>
    entry.name === "Aspect Shrine Token"
  );
  assert.ok(aspectTokenOption);
  assert.ok(aspectTokenOption.entryLinks.some(link =>
    link.name === "Aspect Shrine Token" && link.targetId === "5e81-c897-bf93-0c1f"
  ));

  const shroudRunners = result.reports.find(report => report.unit === "Coureurs Mirages");
  assert.ok(shroudRunners && !shroudRunners.ready);
  assert.ok(shroudRunners.issues.some(issue => issue.code === "ambiguous_enhancement"));
  assert.ok(shroudRunners.issues.some(issue =>
    issue.code === "unmatched_equipment" &&
    issue.details.some(detail => detail.name === "Pistolet shuriken")
  ));

  const sourceShroudRunners = parsed.units.find(unit =>
    unit.name === "Coureurs Mirages"
  );
  assert.ok(sourceShroudRunners);
  const sourceRunnerPistol = sourceShroudRunners.weapons.find(weapon =>
    weapon.name === "Pistolet shuriken"
  );
  assert.ok(sourceRunnerPistol);
  assert.deepEqual(
    {
      A: sourceRunnerPistol.A,
      BSWS: sourceRunnerPistol.BSWS,
      S: sourceRunnerPistol.S,
      AP: sourceRunnerPistol.AP,
      D: sourceRunnerPistol.D
    },
    { A:"1", BSWS:"3+", S:"4", AP:"-1", D:"1" }
  );

  const shroudRunnerModel = catalogueIndex.get("a595-f6b8-d31d-eae8");
  assert.equal(shroudRunnerModel?.name,"Shroud Runner");
  const runnerWargear = shroudRunnerModel.selectionEntryGroups.find(group =>
    group.name === "Wargear 1"
  );
  assert.ok(runnerWargear);
  assert.deepEqual(
    runnerWargear.selectionEntries.map(entry => entry.name),
    ["Close combat weapon, Long rifle, Scatter laser, Shuriken pistol"]
  );
  const runnerComposite = runnerWargear.selectionEntries[0];
  const runnerPistolLink = runnerComposite.entryLinks.find(link =>
    link.name === "Shuriken pistol"
  );
  assert.ok(runnerPistolLink);
  const runnerCataloguePistol = catalogueIndex.get(runnerPistolLink.targetId);
  const runnerCataloguePistolProfile = runnerCataloguePistol.profiles.find(profile =>
    profile.name === "Shuriken pistol" && profile.typeName === "Ranged Weapons"
  );
  assert.ok(runnerCataloguePistolProfile);
  assert.deepEqual(
    {
      A: runnerCataloguePistolProfile.characteristics.A,
      BS: runnerCataloguePistolProfile.characteristics.BS,
      S: runnerCataloguePistolProfile.characteristics.S,
      AP: runnerCataloguePistolProfile.characteristics.AP,
      D: runnerCataloguePistolProfile.characteristics.D
    },
    { A:"1", BS:"2+", S:"4", AP:"-1", D:"1" }
  );
  assert.notEqual(sourceRunnerPistol.BSWS,runnerCataloguePistolProfile.characteristics.BS);
  assert.ok(shroudRunners.issues.some(issue =>
    issue.code === "ambiguous_enhancement"
  ), "The enhancement remains unassigned to any one of the three Shroud Runners.");

  assert.ok(result.reports.find(report => report.unit === "Gardiens de Choc")?.ready);
  assert.ok(result.reports.find(report => report.unit === "Seigneur Fantôme")?.ready);
});


test("Aeldari ROSZ export rejects the full roster but serializes the 14 verified selections", async () => {
  const parsed = extractAlnListJson(
    readFixture(FIXTURES, "aln-aeldari-2000pt-v11.html")
  );
  const pack = makeAeldariPack();
  const resolution = resolveAlnCatalogueUnits({ units: parsed.units }, pack);

  assert.equal(parsed.points, 1915);
  assert.equal(parsed.units.length, 17);
  assert.equal(resolution.ready, false);
  assert.equal(resolution.reports.filter(report => report.ready).length, 14);
  assert.equal(resolution.resolvedUnits.length, 14);
  assert.equal(resolution.reports.filter(report => !report.ready).length, 3);

  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      resolution,
      pack,
      title: parsed.title
    }),
    /toutes les cartes ALN/
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: parsed.title,
    units: resolution.resolvedUnits
  });
  assert.ok(Buffer.isBuffer(archive.buffer));
  assert.match(archive.filename, /\.rosz$/);

  const opened = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(opened.files).filter(file => !file.dir);
  assert.equal(files.length, 1);
  assert.equal(files[0].name, archive.filename.replace(/\.rosz$/i, ".ros"));

  const xml = await files[0].async("string");
  assert.ok(
    xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<roster '),
    "the ROS document must begin with a valid XML declaration and whitespace"
  );
  assert.match(xml, /battleScribeVersion="2\.03"/);
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);

  const $ = cheerio.load(xml, { xmlMode: true });
  const forces = $("roster > forces > force");
  assert.equal(forces.length, 1);
  assert.equal(forces.attr("catalogueId"), pack.rootCatalogue.id);
  assert.equal(forces.attr("catalogueRevision"), String(pack.rootCatalogue.revision));

  const exportedNames = forces.children("selections").children("selection")
    .map((_, selection) => $(selection).attr("name"))
    .get()
    .sort();
  const expectedNames = resolution.reports
    .filter(report => report.ready)
    .map(report => report.catalogueUnitName)
    .sort();
  assert.equal(exportedNames.length, 14);
  assert.deepEqual(exportedNames, expectedNames);
});
