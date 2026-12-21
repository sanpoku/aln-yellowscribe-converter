const test = require("node:test");
const assert = require("node:assert/strict");
const JSZip = require("jszip");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { extractAlnListJson } = require("../converter");
const { buildResolvedRosterArchive } = require("../catalogue-roster-xml");

const SYSTEM_ID = "sys-352e-adc2-7639-d610";

function makePack() {
  const rootXml = `
    <catalogue id="test-root" name="Test Faction" revision="1" gameSystemId="${SYSTEM_ID}" library="false">
      <entryLinks>
        <entryLink id="test-squad-link" name="Test Squad" targetId="test-squad" type="selectionEntry"/>
      </entryLinks>
    </catalogue>`;

  const libraryXml = `
    <catalogue id="test-library" name="Test Faction Library" revision="1" gameSystemId="${SYSTEM_ID}" library="true">
      <selectionEntries>
        <selectionEntry id="test-squad" name="Test Squad" type="unit">
          <selectionEntryGroups>
            <selectionEntryGroup id="test-models" name="Models">
              <selectionEntries>
                <selectionEntry id="test-trooper" name="Test Trooper" type="model">
                  <entryLinks>
                    <entryLink id="bolter-link" name="Bolter" targetId="bolter-option" type="selectionEntry"/>
                  </entryLinks>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
          </selectionEntryGroups>
        </selectionEntry>
      </selectionEntries>
      <sharedSelectionEntries>
        <selectionEntry id="bolter-option" name="Bolter" type="upgrade">
          <profiles>
            <profile id="bolter-profile" name="Bolter" typeId="ranged-type" typeName="Ranged Weapons">
              <characteristics>
                <characteristic name="Range" typeId="range">24"</characteristic>
                <characteristic name="A" typeId="attacks">2</characteristic>
                <characteristic name="BS" typeId="bs">3+</characteristic>
                <characteristic name="S" typeId="strength">4</characteristic>
                <characteristic name="AP" typeId="ap">0</characteristic>
                <characteristic name="D" typeId="damage">1</characteristic>
                <characteristic name="Keywords" typeId="keywords">Rapid Fire 1</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
      </sharedSelectionEntries>
    </catalogue>`;

  const gameSystemXml = `
    <gameSystem id="${SYSTEM_ID}" name="Warhammer 40,000 11th Edition" revision="31">
      <costTypes><costType id="points-id" name="pts" hidden="false"/></costTypes>
      <profileTypes>
        <profileType id="unit-type" name="Unit">
          <characteristicTypes>
            <characteristicType id="move" name="M"/>
            <characteristicType id="toughness" name="T"/>
            <characteristicType id="save" name="Sv"/>
            <characteristicType id="wounds" name="W"/>
            <characteristicType id="leadership" name="LD"/>
            <characteristicType id="objective" name="OC"/>
            <characteristicType id="invulnerable" name="InSv"/>
          </characteristicTypes>
        </profileType>
        <profileType id="ranged-type" name="Ranged Weapons">
          <characteristicTypes>
            <characteristicType id="range" name="Range"/>
            <characteristicType id="attacks" name="A"/>
            <characteristicType id="bs" name="BS"/>
            <characteristicType id="strength" name="S"/>
            <characteristicType id="ap" name="AP"/>
            <characteristicType id="damage" name="D"/>
            <characteristicType id="keywords" name="Keywords"/>
          </characteristicTypes>
        </profileType>
        <profileType id="ability-type" name="Abilities">
          <characteristicTypes>
            <characteristicType id="description-id" name="Description"/>
          </characteristicTypes>
        </profileType>
      </profileTypes>
      <forceEntries><forceEntry id="matched-play" name="Matched Play"/></forceEntries>
    </gameSystem>`;

  return parseCataloguePack({ rootXml, libraryXmls: [libraryXml], gameSystemXml });
}

function makeAlnHtml() {
  return `
    <html>
      <head><title>Test Faction Army</title></head>
      <body>
        <h1>Test Faction Army</h1>
        <div class="nom">Test Squad (2)</div>
        <div class="cout">120</div>
        <div class="cont-profil type-profil-1">
          <table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>6</td><td>4</td><td>3+</td><td>2</td><td>6+</td><td>1</td><td>Test Trooper</td></tr>
          </table>
        </div>
        <div class="cont-profil type-profil-4">
          <table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td>Bolter</td><td>24</td><td>2</td><td>3+</td><td>4</td><td>0</td><td>1</td><td>Tir Rapide 1</td></tr>
          </table>
        </div>
        <div class="options">
          <i>Equipement</i> : Bolter (2)<br/>
          <i>Aptitudes</i> : Test Ability<br/>
          <i>Mots-clés</i> : Infanterie, Ligne<br/>
          <i>Mots-clés de faction</i> : Test Faction
        </div>
      </body>
    </html>`;
}

test("complete ALN-to-catalogue pipeline resolves a real-shaped squad and generates a readable ROSZ archive", async () => {
  const pack = makePack();
  const data = extractAlnListJson(makeAlnHtml());
  assert.equal(data.faction, "Test Faction");
  assert.equal(data.points, 120);
  assert.equal(data.units.length, 1);
  assert.deepEqual(data.units[0].modelBreakdown.map(row => [row.name, row.count]), [
    ["Test Trooper", 2]
  ]);
  assert.deepEqual(data.units[0].equipmentItems, [{ name: "Bolter", count: 2 }]);

  const resolution = resolveAlnCatalogueUnits(data, pack);
  assert.equal(resolution.ready, true);
  assert.deepEqual(resolution.reports[0].models, [{
    name: "Test Trooper",
    count: 2,
    equipment: [{
      entryId: "test-squad-link::test-squad::test-models::test-trooper::bolter-link::bolter-option",
      name: "Bolter",
      count: 2
    }]
  }]);

  const archive = await buildResolvedRosterArchive({
    pack,
    title: data.title,
    units: resolution.resolvedUnits
  });
  assert.equal(archive.filename, "Test_Faction_Army.rosz");
  const zip = await JSZip.loadAsync(archive.buffer);
  const roster = zip.file("Test_Faction_Army.ros");
  assert.ok(roster);
  const xml = await roster.async("string");
  assert.match(xml, /gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.match(xml, /catalogueId="test-root"/);
  assert.match(xml, /name="Test Trooper"[^>]*number="2"/);
  assert.match(xml, /name="Bolter"[^>]*number="2"[^>]*type="upgrade"/);
  assert.match(xml, /name="Test Ability"/);
  assert.match(xml, /name="pts" typeId="points-id" value="120"/);
});
