const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const JSZip = require("jszip");
const { parseCataloguePack } = require("../catalogue-xml");
const { resolveAlnCatalogueUnits } = require("../catalogue-pipeline");
const { extractAlnListJson } = require("../converter");
const { buildResolvedRosterArchive, buildResolvedRosterXml, buildResolvedRosterArchiveFromResolution } = require("../catalogue-roster-xml");
const { resolveModelEntries, resolveTopLevelEntry, getConfiguredAlias, resolveAlnModelLoadout } = require("../catalogue-resolver");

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
          <profiles>
            <profile id="test-squad-ability" name="Test Ability" typeId="ability-type" typeName="Abilities">
              <characteristics>
                <characteristic name="Description" typeId="description-id">Rules text must remain out of the parsed ability profile.</characteristic>
              </characteristics>
            </profile>
          </profiles>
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
      <forceEntries><forceEntry id="army-roster" name="Army Roster"/></forceEntries>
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
  const parsedAbility = pack.catalogues[0].selectionEntries.find(entry => entry.id === "test-squad")
    .profiles.find(profile => profile.name === "Test Ability");
  assert.ok(parsedAbility);
  assert.equal(parsedAbility.typeName,"Abilities");
  assert.deepEqual(parsedAbility.characteristics,{});
  const data = extractAlnListJson(makeAlnHtml());
  assert.equal(data.faction, "Non spécifiée");
  assert.deepEqual(data.units[0].factionKeywords, ["Test Faction"]);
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
  assert.match(xml, /<profile[^>]*name="Test Trooper"[^>]*typeName="Unit"/);
  assert.match(xml, /<characteristic name="M" typeId="move">6&quot;<\/characteristic>/);
  assert.match(xml, /name="Bolter"[^>]*number="2"[^>]*type="upgrade"/);
  assert.match(xml, /name="Test Ability"/);
  assert.match(xml, /name="pts" typeId="points-id" value="120"/);
});


function makeBloatDronePack() {
  const rootXml = `
    <catalogue id="death-guard-root" name="Chaos - Death Guard" revision="10602"
      gameSystemId="${SYSTEM_ID}" library="false">
      <entryLinks>
        <entryLink id="bloat-link" name="Foetid Bloat-Drone with Heavy Blight Launcher"
          targetId="bloat-model" type="selectionEntry"/>
      </entryLinks>
    </catalogue>`;

  const libraryXml = `
    <catalogue id="death-guard-library" name="Chaos - Death Guard Library" revision="10602"
      gameSystemId="${SYSTEM_ID}" library="true">
      <sharedSelectionEntries>
        <selectionEntry id="bloat-model" name="Foetid Bloat-Drone with Heavy Blight Launcher" type="model">
          <profiles>
            <profile id="bloat-unit-profile" name="Foetid Bloat-Drone with Heavy Blight Launcher"
              typeId="c547-1836-d8a-ff4f" typeName="Unit">
              <characteristics>
                <characteristic name="M" typeId="e703-ecb6-5ce7-aec1">10"</characteristic>
                <characteristic name="T" typeId="d29d-cf75-fc2d-34a4">9</characteristic>
                <characteristic name="Sv" typeId="450-a17e-9d5e-29da">3+</characteristic>
                <characteristic name="W" typeId="750a-a2ec-90d3-21fe">10</characteristic>
                <characteristic name="LD" typeId="58d2-b879-49c7-43bc">6+</characteristic>
                <characteristic name="OC" typeId="bef7-942a-1a23-59f8">3</characteristic>
                <characteristic name="InSv" typeId="55a7-5b54-c60d-11dc">5+</characteristic>
                <characteristic name="Base" typeId="nr-base-size">60mm</characteristic>
              </characteristics>
            </profile>
          </profiles>
          <categoryLinks>
            <categoryLink name="Vehicle" id="vehicle-link" targetId="dbd4-63-af05-998" primary="true"/>
            <categoryLink name="Faction: Death Guard" id="faction-link" targetId="9888-ddb2-a141-6037" primary="false"/>
            <categoryLink name="Fly" id="fly-link" targetId="425c-6884-e996-9a93" primary="false"/>
          </categoryLinks>
          <selectionEntryGroups>
            <selectionEntryGroup id="bloat-wargear-1" name="Wargear 1"
              defaultSelectionEntryId="heavy-option">
              <constraints>
                <constraint id="heavy-min" field="selections" scope="parent" type="min" value="1"/>
                <constraint id="heavy-max" field="selections" scope="parent" type="max" value="1"/>
              </constraints>
              <selectionEntries>
                <selectionEntry id="heavy-option" name="Heavy blight launcher" type="upgrade">
                  <entryLinks>
                    <entryLink id="heavy-link" name="Heavy blight launcher" targetId="heavy-gear" type="selectionEntry">
                      <constraints>
                        <constraint id="heavy-link-min" field="selections" scope="parent" type="min" value="1"/>
                        <constraint id="heavy-link-max" field="selections" scope="parent" type="max" value="1"/>
                      </constraints>
                    </entryLink>
                  </entryLinks>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
            <selectionEntryGroup id="bloat-wargear-2" name="Wargear 2"
              defaultSelectionEntryId="probe-option">
              <constraints>
                <constraint id="probe-min" field="selections" scope="parent" type="min" value="1"/>
                <constraint id="probe-max" field="selections" scope="parent" type="max" value="1"/>
              </constraints>
              <selectionEntries>
                <selectionEntry id="probe-option" name="Plague probe" type="upgrade">
                  <entryLinks>
                    <entryLink id="probe-link" name="Plague probe" targetId="probe-gear" type="selectionEntry">
                      <constraints>
                        <constraint id="probe-link-min" field="selections" scope="parent" type="min" value="1"/>
                        <constraint id="probe-link-max" field="selections" scope="parent" type="max" value="1"/>
                      </constraints>
                    </entryLink>
                  </entryLinks>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
          </selectionEntryGroups>
        </selectionEntry>
        <selectionEntry id="heavy-gear" name="Heavy blight launcher" type="upgrade">
          <profiles>
            <profile id="heavy-profile" name="Heavy blight launcher"
              typeId="f77d-b953-8fa4-b762" typeName="Ranged Weapons">
              <characteristics>
                <characteristic name="Range" typeId="9896-9419-16a1-92fc">36"</characteristic>
                <characteristic name="A" typeId="3bb-c35f-f54-fb08">D6+2</characteristic>
                <characteristic name="BS" typeId="94d-8a98-cf90-183e">3+</characteristic>
                <characteristic name="S" typeId="2229-f494-25db-c5d3">10</characteristic>
                <characteristic name="AP" typeId="9ead-8a10-520-de15">-2</characteristic>
                <characteristic name="D" typeId="a354-c1c8-a745-f9e3">3</characteristic>
                <characteristic name="Keywords" typeId="7f1b-8591-2fcf-d01c">Blast, Lethal Hits</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
        <selectionEntry id="probe-gear" name="Plague probe" type="upgrade">
          <profiles>
            <profile id="probe-profile" name="Plague probe"
              typeId="8a40-4aaa-c780-9046" typeName="Melee Weapons">
              <characteristics>
                <characteristic name="Range" typeId="914c-b413-91e3-a132">Melee</characteristic>
                <characteristic name="A" typeId="2337-daa1-6682-b110">3</characteristic>
                <characteristic name="WS" typeId="95d1-95f-45b4-11d6">3+</characteristic>
                <characteristic name="S" typeId="ab33-d393-96ce-ccba">6</characteristic>
                <characteristic name="AP" typeId="41a0-1301-112a-e2f2">-1</characteristic>
                <characteristic name="D" typeId="3254-9fe6-d824-513e">1</characteristic>
                <characteristic name="Keywords" typeId="893f-9000-ccf7-648e">Lethal Hits</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
      </sharedSelectionEntries>
    </catalogue>`;

  const gameSystemXml = `
    <gameSystem id="${SYSTEM_ID}" name="Warhammer 40,000 11th Edition" revision="10602">
      <costTypes><costType id="51b2-306e-1021-d207" name="pts" hidden="false"/></costTypes>
      <profileTypes>
        <profileType id="c547-1836-d8a-ff4f" name="Unit">
          <characteristicTypes>
            <characteristicType id="e703-ecb6-5ce7-aec1" name="M"/>
            <characteristicType id="d29d-cf75-fc2d-34a4" name="T"/>
            <characteristicType id="450-a17e-9d5e-29da" name="Sv"/>
            <characteristicType id="750a-a2ec-90d3-21fe" name="W"/>
            <characteristicType id="58d2-b879-49c7-43bc" name="LD"/>
            <characteristicType id="bef7-942a-1a23-59f8" name="OC"/>
            <characteristicType id="55a7-5b54-c60d-11dc" name="InSv"/>
            <characteristicType id="nr-base-size" name="Base"/>
          </characteristicTypes>
        </profileType>
        <profileType id="f77d-b953-8fa4-b762" name="Ranged Weapons">
          <characteristicTypes>
            <characteristicType id="9896-9419-16a1-92fc" name="Range"/>
            <characteristicType id="3bb-c35f-f54-fb08" name="A"/>
            <characteristicType id="94d-8a98-cf90-183e" name="BS"/>
            <characteristicType id="2229-f494-25db-c5d3" name="S"/>
            <characteristicType id="9ead-8a10-520-de15" name="AP"/>
            <characteristicType id="a354-c1c8-a745-f9e3" name="D"/>
            <characteristicType id="7f1b-8591-2fcf-d01c" name="Keywords"/>
          </characteristicTypes>
        </profileType>
        <profileType id="8a40-4aaa-c780-9046" name="Melee Weapons">
          <characteristicTypes>
            <characteristicType id="914c-b413-91e3-a132" name="Range"/>
            <characteristicType id="2337-daa1-6682-b110" name="A"/>
            <characteristicType id="95d1-95f-45b4-11d6" name="WS"/>
            <characteristicType id="ab33-d393-96ce-ccba" name="S"/>
            <characteristicType id="41a0-1301-112a-e2f2" name="AP"/>
            <characteristicType id="3254-9fe6-d824-513e" name="D"/>
            <characteristicType id="893f-9000-ccf7-648e" name="Keywords"/>
          </characteristicTypes>
        </profileType>
        <profileType id="9cc3-6d83-4dd3-9b64" name="Abilities">
          <characteristicTypes><characteristicType id="9b8f-694b-e5-b573" name="Description"/></characteristicTypes>
        </profileType>
      </profileTypes>
      <categoryEntries>
        <categoryEntry id="dbd4-63-af05-998" name="Vehicle" hidden="false"/>
        <categoryEntry id="9888-ddb2-a141-6037" name="Faction: Death Guard" hidden="false"/>
        <categoryEntry id="425c-6884-e996-9a93" name="Fly" hidden="false"/>
      </categoryEntries>
      <forceEntries><forceEntry id="bb9d-299a-ed60-2d8a" name="Army Roster"/></forceEntries>
    </gameSystem>`;

  return parseCataloguePack({ rootXml, libraryXmls:[libraryXml], gameSystemXml });
}

function makeBloatDroneAlnHtml() {
  return `
    <html>
      <head><title>Death Guard : Test Bloat Drone</title></head>
      <body>
        <div class="nom"><span class="escouade">Drone fétide avec Lance-peste lourd</span></div>
        <div class="cout">125</div>
        <div class="cont-profil type-profil-1">
          <table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>10</td><td>9</td><td>3+/5++</td><td>10</td><td>6+</td><td>3</td><td class="libelle"></td></tr>
          </table>
        </div>
        <div class="cont-profil type-profil-4">
          <table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td>Lance-peste lourd</td><td>36</td><td>D6+2</td><td>3+</td><td>10</td><td>-2</td><td>3</td><td>Touches Fatales, Déflagration</td></tr>
            <tr class="line"><td>Sonde de la Peste</td><td>Mêlée</td><td>3</td><td>3+</td><td>6</td><td>-1</td><td>1</td><td>Touches Fatales</td></tr>
          </table>
        </div>
        <div class="options">
          <i>Equipement</i> : Lance-peste lourd, Sonde de la Peste<br/>
          <i>Aptitudes</i> : Fléau Explosif, Bienfait de Nurgle (Aura), Destruction Néfaste D3<br/>
          <i>Mots-clés</i> : Chaos, Démon, Nurgle, Véhicule, Vol<br/>
          <i>Mots-clés de faction</i> : Death Guard
        </div>
      </body>
    </html>`;
}

test("complete ALN-to-catalogue pipeline resolves a Death Guard Foetid Bloat-Drone vehicle and writes both weapon profiles to ROSZ", async () => {
  const pack = makeBloatDronePack();
  const data = extractAlnListJson(makeBloatDroneAlnHtml());

  assert.equal(data.faction,"Non spécifiée");
  assert.deepEqual(data.units[0].factionKeywords,["Death Guard"]);
  assert.equal(data.points,125);
  assert.equal(data.units.length,1);
  assert.equal(data.units[0].name,"Drone fétide avec Lance-peste lourd");
  assert.equal(data.units[0].models,1);
  assert.deepEqual(data.units[0].equipmentItems,[
    { name:"Lance-peste lourd", count:1 },
    { name:"Sonde de la Peste", count:1 }
  ]);
  assert.equal(data.units[0].weapons.length,2);
  assert.equal(data.units[0].weapons[0].A,"D6+2");
  assert.equal(data.units[0].weapons[1].weaponType,"melee");
  assert.equal(data.units[0].stats.InvSv,"5++");

  const config = {
    unitAliases:{
      "Drone fétide avec Lance-peste lourd":"Foetid Bloat-Drone with Heavy Blight Launcher"
    },
    modelAliases:{
      "Drone fétide avec Lance-peste lourd":"Foetid Bloat-Drone with Heavy Blight Launcher"
    },
    equipmentAliases:{
      "Lance-peste lourd":"Heavy blight launcher",
      "Sonde de la Peste":"Plague probe"
    }
  };
  const resolution = resolveAlnCatalogueUnits(data,pack,config);
  assert.equal(resolution.ready,true,JSON.stringify(resolution.issues));
  assert.deepEqual(resolution.reports[0].models,[{
    name:"Foetid Bloat-Drone with Heavy Blight Launcher",
    count:1,
    equipment:[
      {
        entryId:"bloat-link::bloat-model::heavy-link::heavy-gear",
        name:"Heavy blight launcher",
        count:1
      },
      {
        entryId:"bloat-link::bloat-model::probe-link::probe-gear",
        name:"Plague probe",
        count:1
      }
    ]
  }]);

  const archive = await buildResolvedRosterArchive({
    pack,
    title:data.title,
    units:resolution.resolvedUnits
  });
  const opened = await JSZip.loadAsync(archive.buffer);
  const roster = opened.file(archive.filename.replace(/.rosz$/,".ros"));
  assert.ok(roster);
  const xml = await roster.async("string");
  assert.match(xml,/gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.match(xml,/name="Foetid Bloat-Drone with Heavy Blight Launcher"/);
  assert.match(xml,/name="Heavy blight launcher"/);
  assert.match(xml,/name="Plague probe"/);
  assert.match(xml,/name="Vehicle" entryId="dbd4-63-af05-998"/);
  assert.match(xml,/characteristic name="InSv"[^>]*>5\+<\/characteristic>/);
  assert.match(xml,/name="pts" typeId="51b2-306e-1021-d207" value="125"/);

  // YellowScribe reads categories from the top-level model/unit selection.
  assert.ok(xml.includes("</selections><categories><category"));
  assert.ok(xml.includes("</categories><costs><cost name=\"pts\" typeId=\"51b2-306e-1021-d207\" value=\"125\"/></costs></selection></selections></force>"));
  const heavyNameIndex = xml.indexOf('name="Heavy blight launcher"');
  const heavySelectionStart = xml.lastIndexOf("<selection",heavyNameIndex);
  const heavySelectionEnd = xml.indexOf("</selection>",heavySelectionStart);
  assert.ok(heavySelectionStart >= 0 && heavySelectionEnd > heavySelectionStart);
  const heavySelectionXml = xml.slice(heavySelectionStart,heavySelectionEnd);
  assert.ok(!heavySelectionXml.includes("<categories>"));
  assert.ok(!heavySelectionXml.includes("<costs>"));
});


function makePlagueburstCrawlerPack() {
  const rootXml = `
    <catalogue id="death-guard-root" name="Chaos - Death Guard" revision="10602"
      gameSystemId="${SYSTEM_ID}" library="false">
      <entryLinks>
        <entryLink id="crawler-link" name="Plagueburst Crawler"
          targetId="crawler-model" type="selectionEntry"/>
      </entryLinks>
    </catalogue>`;

  const libraryXml = `
    <catalogue id="death-guard-library" name="Chaos - Death Guard Library" revision="10602"
      gameSystemId="${SYSTEM_ID}" library="true">
      <sharedSelectionEntries>
        <selectionEntry id="crawler-model" name="Plagueburst Crawler" type="model">
          <profiles>
            <profile id="crawler-unit-profile" name="Plagueburst Crawler"
              typeId="c547-1836-d8a-ff4f" typeName="Unit">
              <characteristics>
                <characteristic name="M" typeId="e703-ecb6-5ce7-aec1">10"</characteristic>
                <characteristic name="T" typeId="d29d-cf75-fc2d-34a4">10</characteristic>
                <characteristic name="Sv" typeId="450-a17e-9d5e-29da">2+</characteristic>
                <characteristic name="W" typeId="750a-a2ec-90d3-21fe">12</characteristic>
                <characteristic name="LD" typeId="58d2-b879-49c7-43bc">6+</characteristic>
                <characteristic name="OC" typeId="bef7-942a-1a23-59f8">3</characteristic>
                <characteristic name="InSv" typeId="55a7-5b54-c60d-11dc">5+</characteristic>
                <characteristic name="Base" typeId="nr-base-size">Hull</characteristic>
              </characteristics>
            </profile>
            <profile id="crawler-ability-spores" name="Spore-laced Shock Waves"
              typeId="9cc3-6d83-4dd3-9b64" typeName="Abilities">
              <characteristics>
                <characteristic name="Description" typeId="9b8f-694b-e5-b573">When this model selects its targets with Plagueburst mortar weapons, enemy units near the target can be struck by spores.</characteristic>
              </characteristics>
            </profile>
            <profile id="crawler-ability-demise" name="Deadly Demise"
              typeId="9cc3-6d83-4dd3-9b64" typeName="Abilities">
              <characteristics>
                <characteristic name="Description" typeId="9b8f-694b-e5-b573">When this model is destroyed, roll one D6.</characteristic>
              </characteristics>
            </profile>
          </profiles>
          <categoryLinks>
            <categoryLink name="Vehicle" id="crawler-vehicle-link" targetId="vehicle-category" primary="true"/>
            <categoryLink name="Faction: Death Guard" id="crawler-faction-link" targetId="death-guard-category" primary="false"/>
          </categoryLinks>
          <selectionEntryGroups>
            <selectionEntryGroup id="crawler-wargear-1" name="Wargear 1"
              defaultSelectionEntryId="crawler-armour-mortar-choice">
              <constraints>
                <constraint id="crawler-wg1-min" field="selections" scope="parent" type="min" value="1"/>
                <constraint id="crawler-wg1-max" field="selections" scope="parent" type="max" value="1"/>
              </constraints>
              <selectionEntries>
                <selectionEntry id="crawler-armour-mortar-choice"
                  name="Armoured tracks, Plagueburst mortar" type="upgrade">
                  <entryLinks>
                    <entryLink id="crawler-tracks-link" name="Armoured tracks"
                      targetId="crawler-tracks" type="selectionEntry">
                      <constraints>
                        <constraint id="crawler-tracks-min" field="selections" scope="parent" type="min" value="1"/>
                        <constraint id="crawler-tracks-max" field="selections" scope="parent" type="max" value="1"/>
                      </constraints>
                    </entryLink>
                    <entryLink id="crawler-mortar-link" name="Plagueburst mortar"
                      targetId="crawler-mortar" type="selectionEntry">
                      <constraints>
                        <constraint id="crawler-mortar-min" field="selections" scope="parent" type="min" value="1"/>
                        <constraint id="crawler-mortar-max" field="selections" scope="parent" type="max" value="1"/>
                      </constraints>
                    </entryLink>
                  </entryLinks>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
            <selectionEntryGroup id="crawler-wargear-2" name="Wargear 2"
              defaultSelectionEntryId="crawler-entropy-choice">
              <constraints>
                <constraint id="crawler-wg2-min" field="selections" scope="parent" type="min" value="1"/>
                <constraint id="crawler-wg2-max" field="selections" scope="parent" type="max" value="1"/>
              </constraints>
              <selectionEntries>
                <selectionEntry id="crawler-entropy-choice" name="2x Entropy cannon" type="upgrade">
                  <entryLinks>
                    <entryLink id="crawler-entropy-link" name="Entropy cannon"
                      targetId="crawler-entropy" type="selectionEntry">
                      <constraints>
                        <constraint id="crawler-entropy-min" field="selections" scope="parent" type="min" value="2"/>
                        <constraint id="crawler-entropy-max" field="selections" scope="parent" type="max" value="2"/>
                      </constraints>
                    </entryLink>
                  </entryLinks>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
            <selectionEntryGroup id="crawler-wargear-3" name="Wargear 3"
              defaultSelectionEntryId="crawler-heavy-choice">
              <constraints>
                <constraint id="crawler-wg3-min" field="selections" scope="parent" type="min" value="1"/>
                <constraint id="crawler-wg3-max" field="selections" scope="parent" type="max" value="1"/>
              </constraints>
              <selectionEntries>
                <selectionEntry id="crawler-heavy-choice" name="Heavy slugger" type="upgrade">
                  <entryLinks>
                    <entryLink id="crawler-heavy-link" name="Heavy slugger"
                      targetId="crawler-heavy-slugger" type="selectionEntry">
                      <constraints>
                        <constraint id="crawler-heavy-min" field="selections" scope="parent" type="min" value="1"/>
                        <constraint id="crawler-heavy-max" field="selections" scope="parent" type="max" value="1"/>
                      </constraints>
                    </entryLink>
                  </entryLinks>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
          </selectionEntryGroups>
        </selectionEntry>
        <selectionEntry id="crawler-tracks" name="Armoured tracks" type="upgrade">
          <profiles>
            <profile id="crawler-tracks-profile" name="Armoured tracks"
              typeId="8a40-4aaa-c780-9046" typeName="Melee Weapons">
              <characteristics>
                <characteristic name="Range" typeId="914c-b413-91e3-a132">Melee</characteristic>
                <characteristic name="A" typeId="2337-daa1-6682-b110">3</characteristic>
                <characteristic name="WS" typeId="95d1-95f-45b4-11d6">4+</characteristic>
                <characteristic name="S" typeId="ab33-d393-96ce-ccba">6</characteristic>
                <characteristic name="AP" typeId="41a0-1301-112a-e2f2">0</characteristic>
                <characteristic name="D" typeId="3254-9fe6-d824-513e">1</characteristic>
                <characteristic name="Keywords" typeId="893f-9000-ccf7-648e"></characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
        <selectionEntry id="crawler-mortar" name="Plagueburst mortar" type="upgrade">
          <profiles>
            <profile id="crawler-mortar-profile" name="Plagueburst mortar"
              typeId="f77d-b953-8fa4-b762" typeName="Ranged Weapons">
              <characteristics>
                <characteristic name="Range" typeId="9896-9419-16a1-92fc">48"</characteristic>
                <characteristic name="A" typeId="3bb-c35f-f54-fb08">D6+3</characteristic>
                <characteristic name="BS" typeId="94d-8a98-cf90-183e">3+</characteristic>
                <characteristic name="S" typeId="2229-f494-25db-c5d3">8</characteristic>
                <characteristic name="AP" typeId="9ead-8a10-520-de15">-1</characteristic>
                <characteristic name="D" typeId="a354-c1c8-a745-f9e3">2</characteristic>
                <characteristic name="Keywords" typeId="7f1b-8591-2fcf-d01c">Blast, Indirect Fire, Lethal Hits</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
        <selectionEntry id="crawler-entropy" name="Entropy cannon" type="upgrade">
          <profiles>
            <profile id="crawler-entropy-profile" name="Entropy cannon"
              typeId="f77d-b953-8fa4-b762" typeName="Ranged Weapons">
              <characteristics>
                <characteristic name="Range" typeId="9896-9419-16a1-92fc">36"</characteristic>
                <characteristic name="A" typeId="3bb-c35f-f54-fb08">1</characteristic>
                <characteristic name="BS" typeId="94d-8a98-cf90-183e">3+</characteristic>
                <characteristic name="S" typeId="2229-f494-25db-c5d3">10</characteristic>
                <characteristic name="AP" typeId="9ead-8a10-520-de15">-3</characteristic>
                <characteristic name="D" typeId="a354-c1c8-a745-f9e3">D6+1</characteristic>
                <characteristic name="Keywords" typeId="7f1b-8591-2fcf-d01c">Lethal Hits</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
        <selectionEntry id="crawler-heavy-slugger" name="Heavy slugger" type="upgrade">
          <profiles>
            <profile id="crawler-heavy-profile" name="Heavy slugger"
              typeId="f77d-b953-8fa4-b762" typeName="Ranged Weapons">
              <characteristics>
                <characteristic name="Range" typeId="9896-9419-16a1-92fc">36"</characteristic>
                <characteristic name="A" typeId="3bb-c35f-f54-fb08">4</characteristic>
                <characteristic name="BS" typeId="94d-8a98-cf90-183e">3+</characteristic>
                <characteristic name="S" typeId="2229-f494-25db-c5d3">5</characteristic>
                <characteristic name="AP" typeId="9ead-8a10-520-de15">-1</characteristic>
                <characteristic name="D" typeId="a354-c1c8-a745-f9e3">1</characteristic>
                <characteristic name="Keywords" typeId="7f1b-8591-2fcf-d01c">Lethal Hits</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
      </sharedSelectionEntries>
    </catalogue>`;

  const gameSystemXml = `
    <gameSystem id="${SYSTEM_ID}" name="Warhammer 40,000 11th Edition" revision="10602">
      <costTypes><costType id="51b2-306e-1021-d207" name="pts" hidden="false"/></costTypes>
      <profileTypes>
        <profileType id="c547-1836-d8a-ff4f" name="Unit">
          <characteristicTypes>
            <characteristicType id="e703-ecb6-5ce7-aec1" name="M"/>
            <characteristicType id="d29d-cf75-fc2d-34a4" name="T"/>
            <characteristicType id="450-a17e-9d5e-29da" name="Sv"/>
            <characteristicType id="750a-a2ec-90d3-21fe" name="W"/>
            <characteristicType id="58d2-b879-49c7-43bc" name="LD"/>
            <characteristicType id="bef7-942a-1a23-59f8" name="OC"/>
            <characteristicType id="55a7-5b54-c60d-11dc" name="InSv"/>
            <characteristicType id="nr-base-size" name="Base"/>
          </characteristicTypes>
        </profileType>
        <profileType id="f77d-b953-8fa4-b762" name="Ranged Weapons">
          <characteristicTypes>
            <characteristicType id="9896-9419-16a1-92fc" name="Range"/>
            <characteristicType id="3bb-c35f-f54-fb08" name="A"/>
            <characteristicType id="94d-8a98-cf90-183e" name="BS"/>
            <characteristicType id="2229-f494-25db-c5d3" name="S"/>
            <characteristicType id="9ead-8a10-520-de15" name="AP"/>
            <characteristicType id="a354-c1c8-a745-f9e3" name="D"/>
            <characteristicType id="7f1b-8591-2fcf-d01c" name="Keywords"/>
          </characteristicTypes>
        </profileType>
        <profileType id="8a40-4aaa-c780-9046" name="Melee Weapons">
          <characteristicTypes>
            <characteristicType id="914c-b413-91e3-a132" name="Range"/>
            <characteristicType id="2337-daa1-6682-b110" name="A"/>
            <characteristicType id="95d1-95f-45b4-11d6" name="WS"/>
            <characteristicType id="ab33-d393-96ce-ccba" name="S"/>
            <characteristicType id="41a0-1301-112a-e2f2" name="AP"/>
            <characteristicType id="3254-9fe6-d824-513e" name="D"/>
            <characteristicType id="893f-9000-ccf7-648e" name="Keywords"/>
          </characteristicTypes>
        </profileType>
        <profileType id="9cc3-6d83-4dd3-9b64" name="Abilities">
          <characteristicTypes><characteristicType id="9b8f-694b-e5-b573" name="Description"/></characteristicTypes>
        </profileType>
      </profileTypes>
      <categoryEntries>
        <categoryEntry id="vehicle-category" name="Vehicle" hidden="false"/>
        <categoryEntry id="death-guard-category" name="Faction: Death Guard" hidden="false"/>
      </categoryEntries>
      <forceEntries><forceEntry id="bb9d-299a-ed60-2d8a" name="Army Roster"/></forceEntries>
    </gameSystem>`;

  return parseCataloguePack({ rootXml, libraryXmls:[libraryXml], gameSystemXml });
}

function makePlagueburstCrawlerAlnHtml() {
  return `
    <html>
      <head><title>Death Guard : Test Plagueburst Crawler</title></head>
      <body>
        <table><tr><td>
          <p class="nom">Chenillé Crachepeste</p>
          <p class="cout">185</p>
          <div class="profils">
            <div class="cont-profil type-profil-1">
              <table class="profil">
                <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
                <tr class="line"><td>10</td><td>10</td><td>2+/5++</td><td>12</td><td>6+</td><td>3</td><td></td></tr>
              </table>
            </div>
            <div class="cont-profil type-profil-4">
              <table class="profil">
                <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
                <tr class="line"><td>Canon Entropie</td><td>36</td><td>1</td><td>3+</td><td>10</td><td>-3</td><td>D6+1</td><td>Touches Fatales</td></tr>
                <tr class="line"><td>Mortier Crachepeste</td><td>48</td><td>D6+3</td><td>3+</td><td>8</td><td>-1</td><td>2</td><td>Déflagration, Tir Indirect, Touches Fatales</td></tr>
                <tr class="line"><td>Sulfateuse</td><td>36</td><td>4</td><td>3+</td><td>5</td><td>-1</td><td>1</td><td>Touches Fatales</td></tr>
                <tr class="line"><td>Chenilles blindées</td><td>Mêlée</td><td>3</td><td>4+</td><td>6</td><td>0</td><td>1</td><td></td></tr>
              </table>
            </div>
          </div>
          <div class="options">
            <p>Equipement : Canon Entropie (2), Mortier Crachepeste, Sulfateuse, Chenilles blindées</p>
            <p>Aptitudes : Ondes de Choc Mêlées de Spores, Destruction Néfaste, Bienfait de Nurgle (Aura)</p>
            <p>Mots-clés : Chaos, Châssis, Chenillé Crache-peste, Démon, Nurgle, Véhicule</p>
            <p>Mots-clés de faction : Death Guard</p>
          </div>
        </td></tr></table>
      </body>
    </html>`;
}

test("complete ALN-to-catalogue pipeline resolves a Plagueburst Crawler's three wargear groups, composite twin Entropy cannons and all weapon profiles", async () => {
  const pack = makePlagueburstCrawlerPack();
  const data = extractAlnListJson(makePlagueburstCrawlerAlnHtml());

  assert.equal(data.faction,"Non spécifiée");
  assert.deepEqual(data.units[0].factionKeywords,["Death Guard"]);
  assert.equal(data.points,185);
  assert.equal(data.units.length,1);
  assert.equal(data.units[0].name,"Chenillé Crachepeste");
  assert.equal(data.units[0].models,1);
  assert.deepEqual(data.units[0].equipmentItems,[
    {name:"Canon Entropie",count:2},
    {name:"Mortier Crachepeste",count:1},
    {name:"Sulfateuse",count:1},
    {name:"Chenilles blindées",count:1}
  ]);
  assert.equal(data.units[0].stats.T,"10");
  assert.equal(data.units[0].stats.W,"12");
  assert.equal(data.units[0].stats.InvSv,"5++");
  assert.deepEqual(data.units[0].weapons.map(w=>w.name),[
    "Canon Entropie",
    "Mortier Crachepeste",
    "Sulfateuse",
    "Chenilles blindées"
  ]);

  const config = {
    unitAliases:{"Chenillé Crachepeste":"Plagueburst Crawler"},
    modelAliases:{"Chenillé Crachepeste":"Plagueburst Crawler"},
    equipmentAliases:{
      "Canon Entropie":"Entropy cannon",
      "Mortier Crachepeste":"Plagueburst mortar",
      "Sulfateuse":"Heavy slugger",
      "Chenilles blindées":"Armoured tracks"
    }
  };
  const resolution = resolveAlnCatalogueUnits(data,pack,config);
  assert.equal(resolution.ready,true,JSON.stringify(resolution.issues));
  assert.deepEqual(resolution.reports[0].models.map(model=>({
    name:model.name,
    count:model.count,
    equipment:model.equipment.map(item=>({name:item.name,count:item.count}))
      .sort((a,b)=>a.name.localeCompare(b.name))
  })),[{
    name:"Plagueburst Crawler",
    count:1,
    equipment:[
      {name:"Armoured tracks",count:1},
      {name:"Entropy cannon",count:2},
      {name:"Heavy slugger",count:1},
      {name:"Plagueburst mortar",count:1}
    ]
  }]);

  const archive = await buildResolvedRosterArchive({
    pack,
    title:data.title,
    units:resolution.resolvedUnits
  });
  const opened = await JSZip.loadAsync(archive.buffer);
  const roster = opened.file(archive.filename.replace(/.rosz$/,".ros"));
  assert.ok(roster);
  const xml = await roster.async("string");
  assert.match(xml,/name="Plagueburst Crawler"/);
  assert.match(xml,/name="Armoured tracks"/);
  assert.match(xml,/name="Plagueburst mortar"/);
  assert.match(xml,/name="Entropy cannon"/);
  assert.match(xml,/name="Heavy slugger"/);
  assert.match(xml,/name="Vehicle" entryId="vehicle-category"/);
  assert.match(xml,/name="pts" typeId="51b2-306e-1021-d207" value="185"/);
  assert.ok(xml.includes('characteristic name="T"') && xml.includes(">10</characteristic>"));
  assert.ok(xml.includes('characteristic name="W"') && xml.includes(">12</characteristic>"));
  assert.ok(xml.includes('characteristic name="InSv"') && xml.includes(">5+</characteristic>"));
  assert.ok(xml.includes('name="Entropy cannon"'));
  assert.ok(xml.includes('number="2"'));
  assert.ok(xml.includes("Indirect Fire"));
  assert.ok(xml.includes("Lethal Hits"));
});


function makePoxwalkerPack() {
  const rootXml = `
    <catalogue id="death-guard-root" name="Chaos - Death Guard" revision="10602"
      gameSystemId="${SYSTEM_ID}" library="false">
      <entryLinks>
        <entryLink id="poxwalkers-root-link" name="Poxwalkers"
          targetId="poxwalkers-unit" type="selectionEntry"/>
      </entryLinks>
    </catalogue>`;

  const libraryXml = `
    <catalogue id="death-guard-library" name="Chaos - Death Guard Library" revision="10602"
      gameSystemId="${SYSTEM_ID}" library="true">
      <sharedSelectionEntries>
        <selectionEntry id="poxwalkers-unit" name="Poxwalkers" type="unit">
          <profiles>
            <profile id="poxwalkers-ability-curse" name="Curse of the Walking Pox"
              typeId="9cc3-6d83-4dd3-9b64" typeName="Abilities">
              <characteristics>
                <characteristic name="Description" typeId="9b8f-694b-e5-b573">This unit carries the Curse of the Walking Pox.</characteristic>
              </characteristics>
            </profile>
            <profile id="poxwalkers-ability-fnp" name="Feel No Pain"
              typeId="9cc3-6d83-4dd3-9b64" typeName="Abilities">
              <characteristics>
                <characteristic name="Description" typeId="9b8f-694b-e5-b573">This unit has Feel No Pain 5+.</characteristic>
              </characteristics>
            </profile>
          </profiles>
          <categoryLinks>
            <categoryLink name="Infantry" id="poxwalkers-infantry-link" targetId="infantry-category" primary="true"/>
            <categoryLink name="Faction: Death Guard" id="poxwalkers-faction-link" targetId="death-guard-category" primary="false"/>
          </categoryLinks>
          <selectionEntryGroups>
            <selectionEntryGroup id="poxwalkers-models" name="Models">
              <constraints>
                <constraint id="poxwalkers-models-min" field="selections" scope="parent" type="min" value="10"/>
                <constraint id="poxwalkers-models-max" field="selections" scope="parent" type="max" value="20"/>
              </constraints>
              <selectionEntries>
                <selectionEntry id="poxwalker-model" name="Poxwalker" type="model">
                  <constraints>
                    <constraint id="poxwalker-min" field="selections" scope="parent" type="min" value="10"/>
                    <constraint id="poxwalker-max" field="selections" scope="parent" type="max" value="20"/>
                  </constraints>
                  <profiles>
                    <profile id="poxwalker-unit-profile" name="Poxwalker"
                      typeId="c547-1836-d8a-ff4f" typeName="Unit">
                      <characteristics>
                        <characteristic name="M" typeId="e703-ecb6-5ce7-aec1">5"</characteristic>
                        <characteristic name="T" typeId="d29d-cf75-fc2d-34a4">4</characteristic>
                        <characteristic name="Sv" typeId="450-a17e-9d5e-29da">7+</characteristic>
                        <characteristic name="W" typeId="750a-a2ec-90d3-21fe">1</characteristic>
                        <characteristic name="LD" typeId="58d2-b879-49c7-43bc">8+</characteristic>
                        <characteristic name="OC" typeId="bef7-942a-1a23-59f8">1</characteristic>
                        <characteristic name="InSv" typeId="55a7-5b54-c60d-11dc"></characteristic>
                        <characteristic name="Base" typeId="nr-base-size">25mm</characteristic>
                      </characteristics>
                    </profile>
                  </profiles>
                  <selectionEntryGroups>
                    <selectionEntryGroup id="poxwalker-wargear" name="Wargear 1"
                      defaultSelectionEntryId="poxwalker-weapon-choice">
                      <constraints>
                        <constraint id="poxwalker-wargear-min" field="selections" scope="parent" type="min" value="1"/>
                        <constraint id="poxwalker-wargear-max" field="selections" scope="parent" type="max" value="1"/>
                      </constraints>
                      <selectionEntries>
                        <selectionEntry id="poxwalker-weapon-choice" name="Improvised weapon" type="upgrade">
                          <entryLinks>
                            <entryLink id="poxwalker-weapon-link" name="Improvised weapon"
                              targetId="poxwalker-weapon" type="selectionEntry">
                              <constraints>
                                <constraint id="poxwalker-weapon-min" field="selections" scope="parent" type="min" value="1"/>
                                <constraint id="poxwalker-weapon-max" field="selections" scope="parent" type="max" value="1"/>
                              </constraints>
                            </entryLink>
                          </entryLinks>
                        </selectionEntry>
                      </selectionEntries>
                    </selectionEntryGroup>
                  </selectionEntryGroups>
                </selectionEntry>
              </selectionEntries>
            </selectionEntryGroup>
          </selectionEntryGroups>
        </selectionEntry>
        <selectionEntry id="poxwalker-weapon" name="Improvised weapon" type="upgrade">
          <profiles>
            <profile id="poxwalker-weapon-profile" name="Improvised weapon"
              typeId="8a40-4aaa-c780-9046" typeName="Melee Weapons">
              <characteristics>
                <characteristic name="Range" typeId="914c-b413-91e3-a132">Melee</characteristic>
                <characteristic name="A" typeId="2337-daa1-6682-b110">2</characteristic>
                <characteristic name="WS" typeId="95d1-95f-45b4-11d6">5+</characteristic>
                <characteristic name="S" typeId="ab33-d393-96ce-ccba">3</characteristic>
                <characteristic name="AP" typeId="41a0-1301-112a-e2f2">0</characteristic>
                <characteristic name="D" typeId="3254-9fe6-d824-513e">1</characteristic>
                <characteristic name="Keywords" typeId="893f-9000-ccf7-648e">Lethal Hits</characteristic>
              </characteristics>
            </profile>
          </profiles>
        </selectionEntry>
      </sharedSelectionEntries>
    </catalogue>`;

  const gameSystemXml = `
    <gameSystem id="${SYSTEM_ID}" name="Warhammer 40,000 11th Edition" revision="10602">
      <costTypes><costType id="51b2-306e-1021-d207" name="pts" hidden="false"/></costTypes>
      <profileTypes>
        <profileType id="c547-1836-d8a-ff4f" name="Unit">
          <characteristicTypes>
            <characteristicType id="e703-ecb6-5ce7-aec1" name="M"/>
            <characteristicType id="d29d-cf75-fc2d-34a4" name="T"/>
            <characteristicType id="450-a17e-9d5e-29da" name="Sv"/>
            <characteristicType id="750a-a2ec-90d3-21fe" name="W"/>
            <characteristicType id="58d2-b879-49c7-43bc" name="LD"/>
            <characteristicType id="bef7-942a-1a23-59f8" name="OC"/>
            <characteristicType id="55a7-5b54-c60d-11dc" name="InSv"/>
            <characteristicType id="nr-base-size" name="Base"/>
          </characteristicTypes>
        </profileType>
        <profileType id="8a40-4aaa-c780-9046" name="Melee Weapons">
          <characteristicTypes>
            <characteristicType id="914c-b413-91e3-a132" name="Range"/>
            <characteristicType id="2337-daa1-6682-b110" name="A"/>
            <characteristicType id="95d1-95f-45b4-11d6" name="WS"/>
            <characteristicType id="ab33-d393-96ce-ccba" name="S"/>
            <characteristicType id="41a0-1301-112a-e2f2" name="AP"/>
            <characteristicType id="3254-9fe6-d824-513e" name="D"/>
            <characteristicType id="893f-9000-ccf7-648e" name="Keywords"/>
          </characteristicTypes>
        </profileType>
        <profileType id="9cc3-6d83-4dd3-9b64" name="Abilities">
          <characteristicTypes><characteristicType id="9b8f-694b-e5-b573" name="Description"/></characteristicTypes>
        </profileType>
      </profileTypes>
      <categoryEntries>
        <categoryEntry id="infantry-category" name="Infantry" hidden="false"/>
        <categoryEntry id="death-guard-category" name="Faction: Death Guard" hidden="false"/>
      </categoryEntries>
      <forceEntries><forceEntry id="bb9d-299a-ed60-2d8a" name="Army Roster"/></forceEntries>
    </gameSystem>`;

  return parseCataloguePack({ rootXml, libraryXmls:[libraryXml], gameSystemXml });
}

function makePoxwalkerAlnHtml() {
  return `
    <html>
      <head><title>Death Guard : Test Poxwalkers</title></head>
      <body>
        <table><tr><td>
          <p class="nom">Véroleux (10)</p>
          <p class="cout">65</p>
          <div class="profils">
            <div class="cont-profil type-profil-4">
              <table class="profil">
                <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
                <tr class="line"><td>Arme improvisée</td><td>Mêlée</td><td>2</td><td>5+</td><td>3</td><td>0</td><td>1</td><td>Touches Fatales</td></tr>
              </table>
            </div>
          </div>
          <div class="options">
            <p>Equipement : Arme improvisée (10)</p>
            <p>Aptitudes : Malédiction de la Vérole Ambulante, Insensible à la Douleur 5+, Bienfait de Nurgle (Aura)</p>
            <p>Mots-clés : Chaos, Infanterie, Nurgle, Poxwalkers</p>
            <p>Mots-clés de faction : Death Guard</p>
          </div>
        </td></tr></table>
      </body>
    </html>`;
}

test("complete ALN-to-catalogue pipeline resolves a ten-model Poxwalker squad and writes one weapon per model to ROSZ", async () => {
  const pack = makePoxwalkerPack();
  const data = extractAlnListJson(makePoxwalkerAlnHtml());

  assert.equal(data.faction,"Non spécifiée");
  assert.deepEqual(data.units[0].factionKeywords,["Death Guard"]);
  assert.equal(data.points,65);
  assert.equal(data.units.length,1);
  assert.equal(data.units[0].name,"Véroleux");
  assert.equal(data.units[0].models,10);
  assert.deepEqual(data.units[0].equipmentItems,[
    {name:"Arme improvisée",count:10}
  ]);

  const config = {
    unitAliases:{"Véroleux":"Poxwalkers"},
    modelAliases:{"Véroleux":"Poxwalker"},
    equipmentAliases:{"Arme improvisée":"Improvised weapon"}
  };
  const resolution = resolveAlnCatalogueUnits(data,pack,config);
  assert.equal(resolution.ready,true,JSON.stringify(resolution.issues));
  assert.deepEqual(resolution.reports[0].models.map(model=>({
    name:model.name,
    count:model.count,
    equipment:model.equipment.map(item=>({name:item.name,count:item.count}))
  })),[{
    name:"Poxwalker",
    count:10,
    equipment:[{name:"Improvised weapon",count:10}]
  }]);

  const archive = await buildResolvedRosterArchive({
    pack,
    title:data.title,
    units:resolution.resolvedUnits
  });
  const opened = await JSZip.loadAsync(archive.buffer);
  const roster = opened.file(archive.filename.replace(/.rosz$/,".ros"));
  assert.ok(roster);
  const xml = await roster.async("string");
  assert.match(xml,/name="Poxwalkers"/);
  assert.match(xml,/name="Poxwalker"[^>]*number="10"[^>]*type="model"/);
  assert.match(xml,/name="Improvised weapon"/);
  assert.match(xml,/name="Infantry" entryId="infantry-category"/);
  assert.match(xml,/name="pts" typeId="51b2-306e-1021-d207" value="65"/);
  assert.ok(xml.includes('number="10"'));
  assert.ok(xml.includes("Lethal Hits"));
});


function loadPinnedDeathGuardCataloguePack() {
  const fixtureDirectory = path.join(__dirname, "fixtures", "death-guard-11e");
  return parseCataloguePack({
    rootXml: fs.readFileSync(path.join(fixtureDirectory, "Chaos - Death Guard.cat"), "utf8"),
    libraryXmls: [
      fs.readFileSync(path.join(fixtureDirectory, "Chaos - Death Guard Library.cat"), "utf8")
    ],
    gameSystemXml: fs.readFileSync(path.join(fixtureDirectory, "Warhammer 40,000.gst"), "utf8")
  });
}

test("pinned 11th-edition Death Guard catalogue resolves every Death Guard and Nurgle unit entry", () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  assert.equal(pack.rootCatalogue.name, "Chaos - Death Guard");
  assert.equal(pack.gameSystem.id, SYSTEM_ID);
  assert.equal(pack.rootCatalogue.entryLinks.length, 61);

  const unitLinks = pack.rootCatalogue.entryLinks.filter(entry =>
    entry.type === "selectionEntry" && entry.name !== "Detachment"
  );
  const externalFactionAllies = unitLinks.filter(entry =>
    /Knight|War Dog|Titan/.test(entry.name)
  );
  const deathGuardAndNurgleUnits = unitLinks.filter(entry =>
    !/Knight|War Dog|Titan/.test(entry.name)
  );
  assert.equal(externalFactionAllies.length, 24);
  assert.equal(deathGuardAndNurgleUnits.length, 36);
  const unresolved = deathGuardAndNurgleUnits.filter(entry => {
    const resolved = resolveTopLevelEntry(pack.rootCatalogue, pack.catalogues, entry.name);
    return !resolved ||
      resolveModelEntries(resolved.entryId, resolved.target, pack.catalogues).length === 0;
  });
  assert.deepEqual(unresolved.map(entry => entry.name), []);

  const requiredDeathGuardUnits = [
    "Typhus", "Mortarion", "Biologus Putrifier", "Foul Blightspawn", "Icon Bearer",
    "Lord of Contagion", "Lord of Poxes", "Lord of Virulence", "Malignant Plaguecaster",
    "Noxious Blightbringer", "Plague Surgeon", "Tallyman", "Daemon Prince of Nurgle",
    "Daemon Prince of Nurgle with Wings", "Plague Marines", "Chaos Rhino", "Chaos Spawn",
    "Blightlord Terminators", "Deathshroud Terminators", "Poxwalkers", "Foetid Bloat-Drone",
    "Foetid Bloat-Drone with Heavy Blight Launcher", "Myphitic Blight-haulers",
    "Plagueburst Crawler", "Defiler", "Helbrute", "Miasmic Malignifier"
  ];
  const catalogueNames = new Set(unitLinks.map(entry => entry.name));
  assert.deepEqual(requiredDeathGuardUnits.filter(name => !catalogueNames.has(name)), []);
});


test("complete Lot 02 Death Guard roster resolves against the pinned catalogue and writes seven model selections", async () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const data = {
    title: "Death Guard Lot 02",
    units: [
      {
        name: "Myphitic Blight-Haulers",
        points: 105,
        models: 1,
        modelBreakdown: [{ name: "Myphitic Blight-Haulers", count: 1 }],
        modelEquipment: [],
        equipmentItems: [
          { name: "Giclée de bile", count: 1 },
          { name: "Gueule grinçante", count: 1 },
          { name: "Lance-missiles", count: 1 },
          { name: "Multi-fuseur", count: 1 }
        ],
        weapons: [],
        enhancements: []
      },
      {
        name: "Terminators Rouillarques",
        points: 115,
        models: 3,
        modelBreakdown: [
          { name: "Blightlord Champion", count: 1 },
          { name: "Blightlord Terminator", count: 2 }
        ],
        modelEquipment: [{
          modelName: "Blightlord Champion",
          equipment: "Plague combi-bolter, Bubotique blade",
          items: [
            { name: "Plague combi-bolter", count: 1 },
            { name: "Bubotique blade", count: 1 }
          ]
        }],
        equipmentItems: [
          { name: "Plague combi-bolter", count: 2 },
          { name: "Bubotique blade", count: 2 }
        ],
        weapons: [],
        enhancements: []
      },
      {
        name: "Plague Surgeon",
        points: 50,
        models: 1,
        modelBreakdown: [{ name: "Plague Surgeon", count: 1 }],
        modelEquipment: [],
        equipmentItems: [],
        weapons: [],
        enhancements: []
      },
      {
        name: "Corrupteur Nidoreux",
        points: 60,
        models: 1,
        modelBreakdown: [{ name: "Foul Blightspawn", count: 1 }],
        modelEquipment: [],
        equipmentItems: [],
        weapons: [],
        enhancements: []
      },
      {
        name: "Typhus",
        points: 105,
        models: 1,
        modelBreakdown: [{ name: "Typhus", count: 1 }],
        modelEquipment: [],
        equipmentItems: [],
        weapons: [],
        enhancements: []
      }
    ]
  };
  const config = {
    unitAliases: {
      "Myphitic Blight-Haulers": "Myphitic Blight-haulers",
      "Terminators Rouillarques": "Blightlord Terminators",
      "Corrupteur Nidoreux": "Foul Blightspawn"
    },
    modelAliases: {
      "Myphitic Blight-Haulers": "Myphitic Blight-hauler"
    },
    equipmentAliases: {
      "Giclée de bile": "Bile spurt",
      "Gueule grinçante": "Gnashing maw",
      "Lance-missiles": "Missile launcher",
      "Multi-fuseur": "Multi-melta",
      "Plague combi-bolter": "Combi-bolter",
      "Bubotique blade": "Bubotic blade"
    }
  };

  const resolution = resolveAlnCatalogueUnits(data, pack, config);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 5);
  assert.equal(
    resolution.reports.reduce((sum, report) =>
      sum + report.models.reduce((count, model) => count + model.count, 0), 0
    ),
    7
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: data.title,
    units: resolution.resolvedUnits
  });
  const zip = await JSZip.loadAsync(archive.buffer);
  const roster = zip.file("Death_Guard_Lot_02.ros");
  assert.ok(roster);
  const xml = await roster.async("string");
  const modelSelections = [...xml.matchAll(/<selection\b([^>]*)>/g)]
    .map(match => match[1])
    .filter(attributes => /\btype="model"/.test(attributes));
  assert.equal(modelSelections.length, 6);
  assert.equal(
    modelSelections.reduce((sum, attributes) => {
      const match = attributes.match(/\bnumber="(\d+)"/);
      return sum + Number(match?.[1] || 0);
    }, 0),
    7
  );
  for (const name of [
    "Myphitic Blight-hauler",
    "Blightlord Champion",
    "Blightlord Terminator",
    "Plague Surgeon",
    "Foul Blightspawn",
    "Typhus"
  ]) {
    assert.ok(xml.includes(name), name);
  }
});


test("complete Lot 01 Death Guard roster resolves against the pinned catalogue and writes fifteen model counts", async () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const data = {
    title: "Death Guard Lot 01",
    units: [
      {
        name: "Véroleux",
        points: 65,
        models: 10,
        modelBreakdown: [{ name: "Véroleux", count: 10 }],
        modelEquipment: [],
        equipmentItems: [{ name: "Arme improvisée", count: 10 }],
        weapons: [],
        enhancements: []
      },
      {
        name: "Rejeton du Chaos",
        points: 80,
        models: 2,
        modelBreakdown: [{ name: "Rejeton du Chaos", count: 2 }],
        modelEquipment: [],
        equipmentItems: [{ name: "Hideuses Mutations", count: 2 }],
        weapons: [],
        enhancements: []
      },
      {
        name: "Plague Burst Crawler",
        points: 170,
        models: 1,
        modelBreakdown: [{ name: "Plague Burst Crawler", count: 1 }],
        modelEquipment: [],
        equipmentItems: [
          { name: "Chenilles blindées", count: 1 },
          { name: "Mortier Crachepeste", count: 1 },
          { name: "Canon Entropie", count: 2 },
          { name: "Sulfateuse", count: 1 }
        ],
        weapons: [],
        enhancements: []
      },
      {
        name: "Rhino du Chaos",
        points: 85,
        models: 1,
        modelBreakdown: [{ name: "Rhino du Chaos", count: 1 }],
        modelEquipment: [],
        equipmentItems: [
          { name: "Chenilles blindées", count: 1 },
          { name: "Combi-Bolter de la Peste", count: 1 },
          { name: "Combi-Bolter de la Peste additionnel", count: 1 },
          { name: "Lanceur Havoc", count: 1 }
        ],
        weapons: [],
        enhancements: []
      },
      {
        name: "Biologus Putrifer",
        points: 60,
        models: 1,
        modelBreakdown: [{ name: "Biologus Putrifer", count: 1 }],
        modelEquipment: [],
        equipmentItems: [
          { name: "Hyper blight grenade", count: 1 },
          { name: "Pistolet Injector", count: 1 },
          { name: "Couteaux de la Peste", count: 1 }
        ],
        weapons: [],
        enhancements: []
      }
    ]
  };
  const config = {
    unitAliases: {
      "Véroleux": "Poxwalkers",
      "Rejeton du Chaos": "Chaos Spawn",
      "Plague Burst Crawler": "Plagueburst Crawler",
      "Chenillé Crachepeste": "Plagueburst Crawler",
      "Rhino du Chaos": "Chaos Rhino",
      "Biologus Putrifer": "Biologus Putrifier"
    },
    modelAliases: {
      "Véroleux": "Poxwalker",
      "Poxwalkers": "Poxwalker",
      "Rejeton du Chaos": "Chaos Spawn",
      "Plague Burst Crawler": "Plagueburst Crawler",
      "Chenillé Crachepeste": "Plagueburst Crawler",
      "Rhino du Chaos": "Chaos Rhino",
      "Biologus Putrifer": "Biologus Putrifier"
    },
    equipmentAliases: {
      "Arme improvisée": "Improvised weapon",
      "Hideuses Mutations": "Hideous mutations",
      "Canon Entropie": "Entropy cannon",
      "Mortier Crachepeste": "Plagueburst mortar",
      "Sulfateuse": "Heavy slugger",
      "Chenilles blindées": "Armoured tracks",
      "Combi-Bolter de la Peste": "Combi-bolter",
      "Combi-Bolter de la Peste additionnel": "Combi-bolter",
      "Lanceur Havoc": "Havoc launcher",
      "Hyper blight grenade": "Hyper blight grenades",
      "Pistolet Injector": "Injector pistol",
      "Couteaux de la Peste": "Plague knives"
    }
  };

  const resolution = resolveAlnCatalogueUnits(data, pack, config);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 5);
  assert.equal(
    resolution.reports.reduce((sum, report) =>
      sum + report.models.reduce((count, model) => count + model.count, 0), 0
    ),
    15
  );

  const archive = await buildResolvedRosterArchive({
    pack,
    title: data.title,
    units: resolution.resolvedUnits
  });
  const zip = await JSZip.loadAsync(archive.buffer);
  const roster = zip.file("Death_Guard_Lot_01.ros");
  assert.ok(roster);
  const xml = await roster.async("string");
  const modelSelections = [...xml.matchAll(/<selection\b([^>]*)>/g)]
    .map(match => match[1])
    .filter(attributes => /\btype="model"/.test(attributes));
  assert.equal(modelSelections.length, 5);
  assert.equal(
    modelSelections.reduce((sum, attributes) => {
      const match = attributes.match(/\bnumber="(\d+)"/);
      return sum + Number(match?.[1] || 0);
    }, 0),
    15
  );
});


test("Lot 03 character defaults resolve safely against the pinned Death Guard catalogue", () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const names = [
    "Lord of Poxes",
    "Lord of Contagion",
    "Lord of Virulence",
    "Tallyman",
    "Noxious Blightbringer"
  ];
  const data = {
    title: "Death Guard Lot 03",
    units: names.map(name => ({
      name,
      models: 1,
      modelBreakdown: [{ name, count: 1 }],
      modelEquipment: [],
      equipmentItems: [],
      weapons: [],
      enhancements: []
    }))
  };
  const resolution = resolveAlnCatalogueUnits(data, pack);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 5);
  for (const report of resolution.reports) {
    assert.equal(report.ready, true, report.unit);
    assert.equal(report.models.length, 1, report.unit);
    assert.ok(report.models[0].equipment.length > 0, report.unit);
  }
});


test("Lot 04 character and daemon defaults resolve safely against the pinned Death Guard catalogue", () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const names = [
    "Malignant Plaguecaster",
    "Icon Bearer",
    "Mortarion",
    "Daemon Prince of Nurgle",
    "Daemon Prince of Nurgle with Wings"
  ];
  const data = {
    title: "Death Guard Lot 04",
    units: names.map(name => ({
      name,
      models: 1,
      modelBreakdown: [{ name, count: 1 }],
      modelEquipment: [],
      equipmentItems: [],
      weapons: [],
      enhancements: []
    }))
  };
  const resolution = resolveAlnCatalogueUnits(data, pack);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 5);
  for (const report of resolution.reports) {
    assert.equal(report.ready, true, report.unit);
    assert.equal(report.models.length, 1, report.unit);
    assert.ok(report.models[0].equipment.length > 0, report.unit);
  }
});


test("Lot 05 vehicle and walker defaults resolve safely against the pinned Death Guard catalogue", () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const names = [
    "Chaos Predator Annihilator",
    "Chaos Predator Destructor",
    "Chaos Land Raider",
    "Defiler",
    "Helbrute"
  ];
  const data = {
    title: "Death Guard Lot 05",
    units: names.map(name => ({
      name,
      models: 1,
      modelBreakdown: [{ name, count: 1 }],
      modelEquipment: [],
      equipmentItems: [],
      weapons: [],
      enhancements: []
    }))
  };
  const resolution = resolveAlnCatalogueUnits(data, pack);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 5);
  for (const report of resolution.reports) {
    assert.equal(report.ready, true, report.unit);
    assert.equal(report.models.length, 1, report.unit);
    assert.ok(report.models[0].equipment.length > 0, report.unit);
  }
});


test("Lot 06 Nurgle ally model groups resolve safely against the pinned Death Guard catalogue", () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const data = {
    title: "Death Guard Lot 06",
    units: [["Beasts of Nurgle",1],["Great Unclean One",1],["Nurglings",3],["Plague Drones",3],["Plaguebearers",10]].map(([name, count]) => ({
      name,
      models: count,
      modelBreakdown: [{ name, count }],
      modelEquipment: [],
      equipmentItems: [],
      weapons: [],
      enhancements: []
    }))
  };
  const config = {
    modelAliases: {
      "Beasts of Nurgle": "Beast of Nurgle",
      "Nurglings": "Nurgling Swarm"
    }
  };
  const resolution = resolveAlnCatalogueUnits(data, pack, config);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 5);
  assert.equal(
    resolution.reports.reduce((sum, report) =>
      sum + report.models.reduce((count, model) => count + model.count, 0), 0
    ),
    18
  );
});


test("Lot 07 Death Guard fortification and variants resolve with catalogue default equipment", () => {
  const pack = loadPinnedDeathGuardCataloguePack();
  const names = [
    "Foetid Bloat-Drone",
    "Miasmic Malignifier",
    "Rotigus"
  ];
  const data = {
    title: "Death Guard Lot 07",
    units: names.map(name => ({
      name,
      models: 1,
      modelBreakdown: [{ name, count: 1 }],
      modelEquipment: [],
      equipmentItems: [],
      weapons: [],
      enhancements: []
    }))
  };
  const resolution = resolveAlnCatalogueUnits(data, pack);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.reports, null, 2));
  assert.equal(resolution.reports.length, 3);
  for (const report of resolution.reports) {
    assert.equal(report.ready, true, report.unit);
    assert.equal(report.models.length, 1, report.unit);
    assert.ok(report.models[0].equipment.length > 0, report.unit);
  }
});


test("unmatched ALN enhancements survive ROSZ export as visible note profiles", async () => {
  const pack = makePack();
  const enhancement = "[Force d'assaut Firestorm] Creuset des Combats";
  const data = {
    title: "Test Faction Enhancement",
    points: 120,
    units: [{
      name: "Test Squad",
      sourceName: "Test Squad",
      models: 2,
      points: 120,
      modelBreakdown: [{
        name: "Test Trooper",
        count: 2,
        stats: { M: "6", T: "4", SV: "3+", W: "2", LD: "6+", OC: "1" }
      }],
      equipmentItems: [{ name: "Bolter", count: 2 }],
      modelEquipment: [],
      weapons: [],
      abilities: ["Test Ability"],
      enhancements: [enhancement],
      isWarlord: false
    }]
  };
  const resolution = resolveAlnCatalogueUnits(data, pack);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.issues, null, 2));
  assert.deepEqual(resolution.resolvedUnits[0].loadout.unresolvedEnhancements, [enhancement]);

  const archive = await buildResolvedRosterArchive({
    pack,
    title: data.title,
    units: resolution.resolvedUnits
  });
  const zip = await JSZip.loadAsync(archive.buffer);
  const roster = zip.file(archive.filename.replace(/.rosz$/,".ros"));
  assert.ok(roster);
  const xml = await roster.async("string");
  assert.ok(xml.includes('name="Optimisation ALN : [Force d&apos;assaut Firestorm] Creuset des Combats"'));
  assert.ok(xml.includes("Conservée depuis ALN comme note"));
});

test("ALN terrain components are preserved as notes without creating extra catalogue model selections", async () => {
  const pack = makePack();
  const data = {
    title: "Test Miasmic Malignifier",
    points: 120,
    units: [{
      name: "Test Squad",
      sourceName: "Test Squad",
      models: 1,
      points: 120,
      modelBreakdown: [{
        name: "Test Trooper",
        count: 1,
        stats: { M: "6", T: "4", SV: "3+", W: "2", LD: "6+", OC: "1" }
      }],
      equipmentItems: [{ name: "Bolter", count: 1 }],
      modelEquipment: [],
      modelComponents: [{
        name: "Pox Furnace",
        count: 1,
        kind: "terrain_component",
        attachedTo: "Test Squad",
        countsAsModel: false,
        description: "Composant physique associé au modèle unique ; ne crée pas une sélection indépendante."
      }],
      listedPhysicalParts: 2,
      weapons: [],
      abilities: ["Test Ability"],
      enhancements: [],
      isWarlord: false
    }]
  };
  const resolution = resolveAlnCatalogueUnits(data,pack);
  assert.equal(resolution.ready,true,JSON.stringify(resolution.issues,null,2));
  assert.equal(resolution.reports[0].listedPhysicalParts,2);
  assert.deepEqual(resolution.reports[0].modelComponents.map(item=>item.name),["Pox Furnace"]);
  assert.deepEqual(resolution.reports[0].models.map(model=>[model.name,model.count]),[
    ["Test Trooper",1]
  ]);

  const rosterXml = buildResolvedRosterXml({
    pack,
    title:data.title,
    units:resolution.resolvedUnits
  });
  assert.match(rosterXml,/name="Test Trooper"[^>]*number="1"/);
  assert.match(rosterXml,/name="Composant physique ALN : Pox Furnace"/);
  assert.match(rosterXml,/ne crée pas une sélection indépendante/);
  assert.doesNotMatch(rosterXml,/name="Pox Furnace"[^>]*type="model"/);
});


test("catalogue models without Unit profiles use ALN stats and never receive invented characteristics", async () => {
  const pack = makePack();
  const data = extractAlnListJson(makeAlnHtml());
  const resolution = resolveAlnCatalogueUnits(data,pack);
  assert.equal(resolution.ready,true,JSON.stringify(resolution.issues));

  const missingStats = structuredClone(data);
  missingStats.units[0].stats = {};
  missingStats.units[0].modelBreakdown = [{name:"Test Trooper",count:2,stats:null}];
  const unresolvedStats = resolveAlnCatalogueUnits(missingStats,pack);
  assert.equal(unresolvedStats.ready,true,JSON.stringify(unresolvedStats.issues));
  await assert.rejects(
    buildResolvedRosterArchive({pack,title:"Missing model stats",units:unresolvedStats.resolvedUnits}),
    /No Unit characteristic profile is available for Test Trooper/
  );
});


test("configured aliases normalize French accents, case and punctuation safely", () => {
  const aliases = {
    "Lance-peste lourd": "Heavy blight launcher",
    "Sonde de la Peste": "Plague probe"
  };

  assert.equal(
    getConfiguredAlias(aliases, "LANCE PESTE LOURD"),
    "Heavy blight launcher"
  );
  assert.equal(
    getConfiguredAlias(aliases, "LANCE-PESTE LOuRD"),
    "Heavy blight launcher"
  );
  assert.equal(
    getConfiguredAlias(aliases, "sonde de la peste"),
    "Plague probe"
  );
  assert.equal(getConfiguredAlias(aliases, "unknown equipment"), undefined);

  const scoped = { "Drone fétide": { modelAliases: { "Drone fétide": "Foetid Bloat-Drone" } } };
  assert.deepEqual(getConfiguredAlias(scoped, "DRONE FETIDE"), scoped["Drone fétide"]);

  assert.throws(
    () => getConfiguredAlias({
      "Fusil à plasma": "Plasma gun",
      "Fusil a plasma": "Plasma rifle"
    }, "FUSIL A PLASMA"),
    /Conflicting configured aliases/
  );
  assert.throws(
    () => getConfiguredAlias({
      "Fusil à plasma": "Plasma gun",
      "FUSIL A PLASMA": "Plasma rifle"
    }, "FUSIL A PLASMA"),
    /Conflicting configured aliases/,
    "An exact-key lookup must not hide a normalized collision."
  );
});


test("translated ALN unit names resolve through a unique complete model statline", () => {
  const root = {
    id: "translated-root",
    name: "Test Faction",
    entryLinks: [{
      id: "warrior-squad-link",
      name: "Warrior Squad",
      targetId: "warrior-squad",
      type: "selectionEntry"
    }]
  };
  const unit = {
    id: "warrior-squad",
    name: "Warrior Squad",
    type: "unit",
    selectionEntryGroups: [{
      id: "warrior-models",
      name: "Models",
      selectionEntries: [{
        id: "warrior-model",
        name: "Warrior",
        type: "model",
        profiles: [{
          id: "warrior-unit-profile",
          typeName: "Unit",
          characteristics: {
            M: "6",
            T: "4",
            SV: "3+",
            W: "2",
            LD: "7+",
            OC: "1"
          }
        }]
      }]
    }]
  };
  const library = {
    id: "translated-library",
    name: "Test Faction Library",
    selectionEntries: [unit]
  };
  const alnUnit = {
    name: "Escouade de guerriers",
    models: 5,
    modelBreakdown: [{
      name: "Guerrier",
      count: 5,
      stats: {
        M: "6",
        T: "4",
        Sv: "3+",
        W: "2",
        Ld: "7+",
        OC: "1"
      }
    }],
    weapons: []
  };

  const resolved = resolveTopLevelEntry(
    root,
    [root, library],
    alnUnit.name,
    alnUnit,
    [root]
  );
  assert.equal(resolved?.target?.id, "warrior-squad");
});


test("translated unit fallback rejects a candidate supported by only partial weapon overlap", () => {
  const unitProfile = {
    typeName: "Unit",
    characteristics: {
      M: "6",
      T: "4",
      SV: "3+",
      W: "2",
      LD: "7+",
      OC: "1"
    }
  };
  const partialWeapon = {
    typeName: "Ranged Weapons",
    characteristics: {
      Range: '24"',
      A: "2",
      BS: "3+",
      S: "4",
      AP: "0",
      D: "1"
    }
  };
  const makeUnit = (id, name, modelId, weaponProfile) => ({
    id,
    name,
    type: "unit",
    selectionEntries: [{
      id: modelId,
      name: "Warrior",
      type: "model",
      profiles: [unitProfile],
      selectionEntries: [{
        id: modelId + "-weapon",
        name: "Catalogue weapon",
        type: "upgrade",
        profiles: [weaponProfile]
      }]
    }]
  });
  const first = makeUnit("candidate-a", "Warrior Squad A", "warrior-a", partialWeapon);
  const second = makeUnit("candidate-b", "Warrior Squad B", "warrior-b", {
    typeName: "Ranged Weapons",
    characteristics: {
      Range: '36"',
      A: "1",
      BS: "4+",
      S: "4",
      AP: "0",
      D: "1"
    }
  });
  const root = {
    id: "ambiguous-root",
    name: "Test Faction",
    entryLinks: [
      { id: "candidate-a-link", name: first.name, targetId: first.id, type: "selectionEntry" },
      { id: "candidate-b-link", name: second.name, targetId: second.id, type: "selectionEntry" }
    ]
  };
  const library = {
    id: "ambiguous-library",
    name: "Test Faction Library",
    selectionEntries: [first, second]
  };
  const alnUnit = {
    name: "Escouade de guerriers",
    modelBreakdown: [{
      name: "Guerrier",
      count: 5,
      stats: {
        M: "6",
        T: "4",
        Sv: "3+",
        W: "2",
        Ld: "7+",
        OC: "1"
      }
    }],
    weapons: [
      { name: "Weapon A", Range: '24"', A: "2", BSWS: "3+", S: "4", AP: "0", D: "1" },
      { name: "Weapon B", Range: '12"', A: "1", BSWS: "3+", S: "9", AP: "-4", D: "D6" }
    ]
  };

  const resolved = resolveTopLevelEntry(
    root,
    [root, library],
    alnUnit.name,
    alnUnit,
    [root]
  );
  assert.equal(resolved, null);
});


test("an exact model name cannot override contradictory ALN Unit characteristics", () => {
  const model = {
    name: "Warrior",
    entryId: "unit-link::warrior",
    profiles: [{
      typeName: "Unit",
      characteristics: {
        M: "6",
        T: "4",
        SV: "3+",
        W: "2",
        LD: "7+",
        OC: "1"
      }
    }],
    directOptions: [],
    selectionGroups: []
  };
  const makeUnit = (wounds) => ({
    name: "Warrior Squad",
    models: 5,
    modelBreakdown: [{
      name: "Warrior",
      count: 5,
      stats: {
        M: "6",
        T: "4",
        SV: "3+",
        W: String(wounds),
        LD: "7+",
        OC: "1"
      }
    }],
    modelEquipment: [],
    equipmentItems: [],
    weapons: []
  });

  const matching = resolveAlnModelLoadout([model], makeUnit(2));
  assert.equal(matching.unresolvedModels.length, 0);
  assert.equal(matching.models[0].number, 5);

  const contradictory = resolveAlnModelLoadout([model], makeUnit(3));
  assert.equal(contradictory.ready, false);
  assert.equal(contradictory.unresolvedModels.length, 1);
  assert.match(contradictory.unresolvedModels[0].reason, /ALN model profile conflicts with the exact catalogue model profile/);
});


test("serializes one roster with separate forces for multiple catalogues", async () => {
  const pack = makePack();
  const data = extractAlnListJson(makeAlnHtml());
  const resolution = resolveAlnCatalogueUnits(data,pack);
  assert.equal(resolution.ready,true);

  const secondPack = {
    ...pack,
    rootCatalogue: {
      ...pack.rootCatalogue,
      id: "second-root",
      name: "Second Faction",
      revision: "2"
    }
  };
  const secondUnit = {
    ...resolution.resolvedUnits[0],
    resolvedEntry: {
      ...resolution.resolvedUnits[0].resolvedEntry,
      entryId: "second-squad-link::test-squad"
    }
  };
  const xml = buildResolvedRosterXml({
    title: "Mixed faction roster",
    forces: [
      { pack, units: resolution.resolvedUnits },
      { pack: secondPack, units: [secondUnit], forceName: "Second Force" }
    ]
  });

  assert.equal((xml.match(/<force /g) || []).length,2);
  assert.match(xml,/entryId="army-roster"/);
  assert.match(xml,/catalogueId="test-root"/);
  assert.match(xml,/catalogueId="second-root"/);
  assert.match(xml,/name="Second Force"/);
  assert.match(xml,/name="pts" typeId="points-id" value="240"/);
});

test("refuses a library-only catalogue as a standalone force root", () => {
  const pack = makePack();
  const libraryOnlyPack = {
    ...pack,
    rootCatalogue: { ...pack.rootCatalogue, library: true }
  };
  const resolution = resolveAlnCatalogueUnits(extractAlnListJson(makeAlnHtml()),pack);
  assert.throws(
    () => buildResolvedRosterXml({
      pack: libraryOnlyPack,
      title: "Invalid library root",
      units: resolution.resolvedUnits
    }),
    /library catalogue and cannot be used as a standalone force root/
  );
});


test("multi-faction ROSZ contains one zipped roster XML with separate catalogue-bound forces", async () => {
  const pack = makePack();
  const data = extractAlnListJson(makeAlnHtml());
  const resolution = resolveAlnCatalogueUnits(data,pack);
  assert.equal(resolution.ready,true);

  const secondPack = {
    ...pack,
    rootCatalogue: {
      ...pack.rootCatalogue,
      id: "second-root",
      name: "Second Faction",
      revision: "2"
    }
  };
  const secondUnit = {
    ...resolution.resolvedUnits[0],
    resolvedEntry: {
      ...resolution.resolvedUnits[0].resolvedEntry,
      entryId: "second-squad-link::test-squad"
    }
  };
  const forces = [
    { pack, units: resolution.resolvedUnits },
    { pack: secondPack, units: [secondUnit], forceName: "Second Force" }
  ];
  const archive = await buildResolvedRosterArchiveFromResolution({
    title:"Mixed faction roster",
    resolution:{ready:true,forces}
  });
  await assert.rejects(
    () => buildResolvedRosterArchiveFromResolution({
      title:"Incomplete mixed faction roster",
      resolution:{ready:false,forces}
    }),
    /toutes les cartes ALN/
  );

  const zip = await JSZip.loadAsync(archive.buffer);
  const files = Object.values(zip.files).filter(item => !item.dir);
  assert.equal(files.length,1);
  assert.match(files[0].name,/\.ros$/);
  const xml = await files[0].async("string");
  assert.equal((xml.match(/<force /g) || []).length,2);
  assert.match(xml,/catalogueId="test-root"/);
  assert.match(xml,/catalogueId="second-root"/);
});


test("Miasmic Malignifier ALN page resolves one model, Miasmic gouts and the Pox Furnace note", async () => {
  const { getFactionCatalogueConfig } = require("../catalogue-multi-faction");
  const rootXml =
    '<catalogue id="miasmic-root" name="Death Guard" revision="10602" gameSystemId="' + SYSTEM_ID + '" library="false">' +
      '<entryLinks><entryLink id="miasmic-root-link" name="Miasmic Malignifier" targetId="miasmic-model" type="selectionEntry"/></entryLinks>' +
    '</catalogue>';
  const libraryXml =
    '<catalogue id="miasmic-library" name="Death Guard Library" revision="10602" gameSystemId="' + SYSTEM_ID + '" library="true">' +
      '<selectionEntries>' +
        '<selectionEntry id="miasmic-model" name="Miasmic Malignifier" type="model">' +
          '<profiles><profile id="miasmic-unit-profile" name="Miasmic Malignifier" typeId="unit-type" typeName="Unit">' +
            '<characteristics>' +
              '<characteristic name="M" typeId="move">-</characteristic>' +
              '<characteristic name="T" typeId="toughness">10</characteristic>' +
              '<characteristic name="Sv" typeId="save">3+</characteristic>' +
              '<characteristic name="W" typeId="wounds">12</characteristic>' +
              '<characteristic name="LD" typeId="leadership">6+</characteristic>' +
              '<characteristic name="OC" typeId="objective">0</characteristic>' +
            '</characteristics>' +
          '</profile></profiles>' +
          '<entryLinks><entryLink id="miasmic-gouts-link" name="Miasmic gouts" targetId="miasmic-gouts" type="selectionEntry"/></entryLinks>' +
        '</selectionEntry>' +
      '</selectionEntries>' +
      '<sharedSelectionEntries>' +
        '<selectionEntry id="miasmic-gouts" name="Miasmic gouts" type="upgrade">' +
          '<profiles><profile id="miasmic-gouts-profile" name="Miasmic gouts" typeId="ranged-type" typeName="Ranged Weapons">' +
            '<characteristics>' +
              '<characteristic name="Range" typeId="range">9"</characteristic>' +
              '<characteristic name="A" typeId="attacks">2D6</characteristic>' +
              '<characteristic name="BS" typeId="bs">N/A</characteristic>' +
              '<characteristic name="S" typeId="strength">3</characteristic>' +
              '<characteristic name="AP" typeId="ap">0</characteristic>' +
              '<characteristic name="D" typeId="damage">1</characteristic>' +
              '<characteristic name="Keywords" typeId="keywords">Ignores Cover, Torrent</characteristic>' +
            '</characteristics>' +
          '</profile></profiles>' +
        '</selectionEntry>' +
      '</sharedSelectionEntries>' +
    '</catalogue>';
  const gameSystemXml =
    '<gameSystem id="' + SYSTEM_ID + '" name="Warhammer 40,000 11th Edition" revision="10602">' +
      '<costTypes><costType id="points-id" name="pts" hidden="false"/></costTypes>' +
      '<profileTypes>' +
        '<profileType id="unit-type" name="Unit"><characteristicTypes>' +
          '<characteristicType id="move" name="M"/><characteristicType id="toughness" name="T"/>' +
          '<characteristicType id="save" name="Sv"/><characteristicType id="wounds" name="W"/>' +
          '<characteristicType id="leadership" name="LD"/><characteristicType id="objective" name="OC"/>' +
        '</characteristicTypes></profileType>' +
        '<profileType id="ranged-type" name="Ranged Weapons"><characteristicTypes>' +
          '<characteristicType id="range" name="Range"/><characteristicType id="attacks" name="A"/>' +
          '<characteristicType id="bs" name="BS"/><characteristicType id="strength" name="S"/>' +
          '<characteristicType id="ap" name="AP"/><characteristicType id="damage" name="D"/>' +
          '<characteristicType id="keywords" name="Keywords"/>' +
        '</characteristicTypes></profileType>' +
        '<profileType id="ability-type" name="Abilities"><characteristicTypes>' +
          '<characteristicType id="description-id" name="Description"/>' +
        '</characteristicTypes></profileType>' +
      '</profileTypes>' +
      '<forceEntries><forceEntry id="army-roster" name="Army Roster"/></forceEntries>' +
    '</gameSystem>';

  const pack = parseCataloguePack({
    rootXml,
    libraryXmls: [libraryXml],
    gameSystemXml
  });
  const html = [
    "<html><body><table><tr><td>",
    '<div class="nom">Miasmic Malignifier (1 + 1)</div>',
    '<div class="cout">105</div>',
    '<div class="profils">',
    '<div class="cont-profil type-profil-1"><table class="profil">',
    "<tr><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>",
    "<tr><td>-</td><td>10</td><td>3+</td><td>12</td><td>6+</td><td>0</td><td></td></tr>",
    "</table></div>",
    '<div class="cont-profil type-profil-4"><table class="profil">',
    "<tr><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>",
    "<tr><td>Puanteur toxique</td><td>9</td><td>2D6</td><td>N/A</td><td>3</td><td>0</td><td>1</td><td>Ignore Couvert, Torrent</td></tr>",
    "</table></div></div>",
    '<div class="options">',
    "<i>Equipement</i> : Noxious stink<br/>",
    "<i>Aptitudes</i> : Putrecent Fog (Aura), Ceramite Cover, Fortification, Deadly Demise D3<br/>",
    "<i>Mots-clés</i> : Chaos, Frame, Miasmic Malignifier, Fortification, Smoke, Nurgle<br/>",
    "<i>Mots-clés de faction</i> : Death Guard + Pox Furnace",
    "</div></td></tr></table></body></html>"
  ].join("");

  const data = extractAlnListJson(html);
  assert.equal(data.units.length, 1);
  assert.equal(data.units[0].models, 1);
  assert.equal(data.units[0].listedPhysicalParts, 2);

  const config = getFactionCatalogueConfig({}, { id: "death-guard" });
  const resolution = resolveAlnCatalogueUnits(data, pack, config);
  assert.equal(resolution.ready, true, JSON.stringify(resolution.issues, null, 2));
  assert.deepEqual(resolution.reports[0].models.map(model => [
    model.name,
    model.count,
    model.equipment.map(item => [item.name, item.count])
  ]), [[
    "Miasmic Malignifier",
    1,
    [["Miasmic gouts", 1]]
  ]]);
  assert.deepEqual(resolution.reports[0].modelComponents.map(item => item.name), [
    "Pox Furnace"
  ]);

  const rosterXml = buildResolvedRosterXml({
    pack,
    title: data.title,
    units: resolution.resolvedUnits
  });
  assert.match(rosterXml, /name="Miasmic Malignifier"[^>]*number="1"[^>]*type="model"/);
  assert.match(rosterXml, /name="Miasmic gouts"[^>]*number="1"[^>]*type="upgrade"/);
  assert.match(rosterXml, /name="Composant physique ALN : Pox Furnace"/);
  assert.doesNotMatch(rosterXml, /name="Pox Furnace"[^>]*type="model"/);
});
