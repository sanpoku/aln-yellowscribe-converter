const test = require("node:test");
const assert = require("node:assert/strict");
const { buildRosterXml, extractAlnListJson } = require("../converter");

function unit(name, models, points = 100) {
  return {
    name, models, points,
    stats: { M: "7", T: "3", SV: "4+", W: "1", LD: "7+", OC: "2", InvSv: "" },
    weapons: [], abilities: [], equipment: [], keywords: []
  };
}

test("Aeldari export keeps the NewRecruit catalogue and Guardian platform split", () => {
  const pointFreeUnit = unit("Guardian Defenders (10 + 1)", 11);
  delete pointFreeUnit.points;
  const xml = buildRosterXml({
    title: "Aeldari regression test",
    faction: "Aldari aln",
    units: [pointFreeUnit]
  });
  assert.match(xml, /catalogueId="34a5-8c7e-f468-82d1"/);
  assert.match(xml, /entryId="db9e-df49-2d53-3dca::e78a-4442-4ed2-66bf"/);
  assert.match(xml, /name="Guardian Defender"[^>]*number="10"/);
  assert.match(xml, /name="Heavy Weapon Platform"[^>]*number="1"/);
  assert.doesNotMatch(xml, /<costs>|<cost\b/);
});

test("Dark Angels export preserves its catalogue identity and omits source point costs", () => {
  const xml = buildRosterXml({
    title: "Dark Angels regression test",
    faction: "Dark Angels",
    points: 2000,
    units: [unit("Lion El'Jonson", 1, 315)]
  });
  assert.match(xml, /catalogueId="470a-6daa-9014-12df"/);
  assert.match(xml, /entryId="b74b-59ba-5719-319d::15d3-ebc7-d28b-daf4"/);
  assert.doesNotMatch(xml, /<costs>|<cost\\b|<points\\b/);
});

test("unsupported factions fail closed instead of borrowing another faction catalogue", () => {
  assert.throws(
    () => buildRosterXml({ title: "Unknown", faction: "Necrons", units: [unit("Overlord", 1)] }),
    /Faction non prise en charge/
  );
});

test("unknown units in a supported faction fail closed", () => {
  assert.throws(
    () => buildRosterXml({ title: "Aeldari", faction: "Aeldari", units: [unit("Invented Unit", 1)] }),
    /Unité non référencée/
  );
});


test("catalogue resolver reconstructs NewRecruit composite entry and group IDs", () => {
  const {
    linkedEntryPath,
    linkedChildEntryPath,
    linkedGroupPath,
    resolveTopLevelEntry
  } = require("../catalogue-resolver");
  const root = {
    entryLinks: [{ name: "Plague Marines", id: "a8a4-008f-259c-f907", targetId: "8467-b3a2-2597-de0d" }]
  };
  const library = {
    sharedSelectionEntries: [{ id: "8467-b3a2-2597-de0d", name: "Plague Marines", type: "unit" }]
  };
  const resolved = resolveTopLevelEntry(root, [library], "Plague Marines");
  assert.equal(resolved.entryId, "a8a4-008f-259c-f907::8467-b3a2-2597-de0d");
  assert.equal(linkedEntryPath(root.entryLinks[0], library.sharedSelectionEntries[0]), resolved.entryId);
  assert.equal(linkedChildEntryPath(root.entryLinks[0], { id: "093b-1db9-4498-1db1" }), "a8a4-008f-259c-f907::093b-1db9-4498-1db1");
  assert.equal(linkedChildEntryPath(root.entryLinks[0], { id: "target", link: { id: "weapon-link", targetId: "weapon-target" } }), "a8a4-008f-259c-f907::weapon-link::weapon-target");
  assert.equal(linkedGroupPath(root.entryLinks[0], { id: "646e-5054-de90-9077" }), "a8a4-008f-259c-f907::646e-5054-de90-9077");
});

test("catalogue resolver rejects incomplete composite ID sources", () => {
  const { linkedEntryPath, linkedGroupPath } = require("../catalogue-resolver");
  assert.throws(() => linkedEntryPath({ id: "link" }, {}), /must have IDs/);
  assert.throws(() => linkedGroupPath({}, { id: "group" }), /Parent catalogue path must be provided/);
});


test("Death Guard catalogue resolves squad models and nested weapon choices", () => {
  const { resolveModelEntries, resolveGroupOptions } = require("../catalogue-resolver");
  const rootLink = { id: "a8a4-008f-259c-f907" };
  const plagueMarines = {
    selectionEntryGroups: [{
      name: "Models",
      id: "646e-5054-de90-9077",
      selectionEntries: [
        { name: "Plague Champion", id: "093b-1db9-4498-1db1", type: "model", profiles: [], selectionEntryGroups: [{
          name: "Wargear 1", id: "5a96-a363-10cb-a79b", selectionEntries: [{
            name: "Bolt pistol", id: "41f4-64b8-a2f7-c49c", type: "upgrade",
            entryLinks: [{ name: "Bolt pistol", id: "d07f-a904-1ad5-b945", targetId: "cb66-ea67-29a2-316d" }]
          }]
        }] },
        { name: "Plague Marine", id: "740c-93e4-2625-5e22", type: "model", profiles: [] }
      ]
    }]
  };
  const models = resolveModelEntries(rootLink, plagueMarines);
  assert.equal(models.length, 2);
  assert.equal(models[0].entryId, "a8a4-008f-259c-f907::646e-5054-de90-9077::093b-1db9-4498-1db1");
  assert.equal(models[0].entryGroupId, "a8a4-008f-259c-f907::646e-5054-de90-9077");
  assert.equal(models[1].from, "group");
  const championWeaponGroup = models[0].selectionGroups[0];
  assert.equal(championWeaponGroup.entryGroupId, "a8a4-008f-259c-f907::646e-5054-de90-9077::093b-1db9-4498-1db1::5a96-a363-10cb-a79b");
  assert.equal(championWeaponGroup.options[0].entryId, "a8a4-008f-259c-f907::646e-5054-de90-9077::093b-1db9-4498-1db1::d07f-a904-1ad5-b945::cb66-ea67-29a2-316d");

  const wargear = {
    name: "Wargear 2",
    id: "48a3-9d23-b145-1a3d",
    selectionEntries: [{
      name: "Manreaper, Plaguespurt gauntlet",
      id: "8d12-3bbd-5d12-809d",
      type: "upgrade",
      defaultAmount: 1,
      entryLinks: [{ name: "Manreaper", id: "4dec-54a7-9bf8-6d32", targetId: "b690-d39b-2706-7e57", type: "selectionEntry" }]
    }]
  };
  const choices = resolveGroupOptions(rootLink, wargear);
  assert.equal(choices[0].entryId, "a8a4-008f-259c-f907::4dec-54a7-9bf8-6d32::b690-d39b-2706-7e57");
  assert.equal(choices[0].entryGroupId, "a8a4-008f-259c-f907::48a3-9d23-b145-1a3d");
  const nestedChoices = resolveGroupOptions(models[0].entryId, wargear);
  assert.equal(nestedChoices[0].entryId, "a8a4-008f-259c-f907::646e-5054-de90-9077::093b-1db9-4498-1db1::4dec-54a7-9bf8-6d32::b690-d39b-2706-7e57");
});


test("Death Guard top-level catalogue links match the current BSData 11e identities", () => {
  const { resolveTopLevelEntry } = require("../catalogue-resolver");
  const root = {
    entryLinks: [
      { name: "Typhus", id: "17ec-2b07-8c4c-cf1", targetId: "e6a4-7055-fd23-5123" },
      { name: "Lord of Contagion", id: "10a1-5896-98da-8c7c", targetId: "8700-3d3-efbb-ef8d" },
      { name: "Plague Marines", id: "7ff5-9b50-8c58-b32e", targetId: "8467-b3a2-2597-de0d" },
      { name: "Poxwalkers", id: "87a0-216e-215b-d3c8", targetId: "7c30-1e92-2faa-eb03" },
      { name: "Deathshroud Terminators", id: "76ab-697e-17ea-5edf", targetId: "83e8-ebb7-785a-2115" }
    ]
  };
  const entries = root.entryLinks.map(link => ({ id: link.targetId, name: link.name, type: link.name.includes("Marines") || link.name.includes("Walkers") || link.name.includes("Terminators") ? "unit" : "model" }));
  for (const link of root.entryLinks) {
    const resolved = resolveTopLevelEntry(root, [{ selectionEntries: entries }], link.name);
    assert.equal(resolved.entryId, link.id + "::" + link.targetId);
    assert.equal(resolved.name, link.name);
  }
});


test("Death Guard resolver handles direct Plague Marine models and grouped special-weapon models", () => {
  const { resolveModelEntries } = require("../catalogue-resolver");
  const unitPath = "7ff5-9b50-8c58-b32e::8467-b3a2-2597-de0d";
  const plagueMarines = {
    selectionEntries: [
      {
        id: "96c2-dfc7-57e9-e28a",
        name: "Plague Marine w/ boltgun",
        type: "model",
        entryLinks: [{ id: "c0ef-5671-c6be-798a", targetId: "b024-c778-fecb-d386", name: "Plague knives" }]
      }
    ],
    selectionEntryGroups: [{
      id: "cb44-b5c1-d177-026b",
      name: "Special weapons",
      selectionEntries: [{
        id: "a814-bef0-d765-743",
        name: "Plague Marine w/ blight launcher",
        type: "model",
        entryLinks: [{ id: "2ed3-59c9-6960-a147", targetId: "bc73-389d-4684-51f", name: "Blight launcher" }]
      }]
    }]
  };
  const models = resolveModelEntries(unitPath, plagueMarines);
  assert.equal(models.length, 2);
  assert.equal(models[0].entryId, unitPath + "::96c2-dfc7-57e9-e28a");
  assert.equal(models[0].from, "entry");
  assert.equal(models[1].entryId, unitPath + "::cb44-b5c1-d177-026b::a814-bef0-d765-743");
  assert.equal(models[1].entryGroupId, unitPath + "::cb44-b5c1-d177-026b");
  assert.equal(models[1].from, "group");
  assert.equal(models[1].directOptions[0].entryId, unitPath + "::cb44-b5c1-d177-026b::a814-bef0-d765-743::2ed3-59c9-6960-a147::bc73-389d-4684-51f");
  assert.equal(models[1].directOptions[0].from, "entry");
});

test("catalogue resolver preserves composite paths for models nested in subgroup hierarchies", () => {
  const { resolveModelEntries } = require("../catalogue-resolver");
  const unitPath = "root-link::unit-target";
  const nested = {
    selectionEntryGroups: [{
      id: "outer-group",
      name: "Squad options",
      selectionEntryGroups: [{
        id: "inner-group",
        name: "Specialists",
        selectionEntries: [{
          id: "special-model",
          name: "Special Weapon Marine",
          type: "model",
          profiles: []
        }]
      }]
    }]
  };
  const models = resolveModelEntries(unitPath, nested);
  assert.equal(models.length, 1);
  assert.equal(models[0].entryId, "root-link::unit-target::outer-group::inner-group::special-model");
  assert.equal(models[0].entryGroupId, "root-link::unit-target::outer-group::inner-group");
  assert.equal(models[0].from, "group");
  assert.equal(models[0].group, "Squad options::Specialists");
});

test("catalogue resolver walks nested wargear groups on individual models", () => {
  const { resolveModelEntries } = require("../catalogue-resolver");
  const unitPath = "dg-link::plague-marines";
  const unit = {
    selectionEntries: [{
      id: "champion",
      name: "Plague Champion",
      type: "model",
      selectionEntryGroups: [{
        id: "wargear",
        name: "Wargear",
        selectionEntryGroups: [{
          id: "ranged-choice",
          name: "Ranged Weapon",
          selectionEntries: [{
            id: "plague-pistol",
            name: "Plague pistol",
            type: "upgrade",
            profiles: [{ name: "Plague pistol", typeName: "Ranged Weapons" }]
          }]
        }]
      }]
    }]
  };
  const models = resolveModelEntries(unitPath, unit);
  assert.equal(models.length, 1);
  const outer = models[0].selectionGroups[0];
  const inner = outer.selectionGroups[0];
  assert.equal(outer.entryGroupId, unitPath + "::champion::wargear");
  assert.equal(inner.entryGroupId, unitPath + "::champion::wargear::ranged-choice");
  assert.equal(inner.options[0].entryId, unitPath + "::champion::wargear::plague-pistol");
  assert.equal(inner.options[0].entryGroupId, inner.entryGroupId);
  assert.equal(inner.options[0].group, "Wargear::Ranged Weapon");
});


test("isolated Death Guard XML serializer keeps model-specific weapons nested under their owner", () => {
  const { resolveModelEntries } = require("../catalogue-resolver");
  const { serializeResolvedModel } = require("../death-guard-xml");
  const unitPath = "dg-link::plague-marines";
  const catalogueUnit = {
    selectionEntries: [{
      id: "champion", name: "Plague Champion", type: "model",
      selectionEntryGroups: [{
        id: "wargear", name: "Wargear",
        selectionEntryGroups: [{
          id: "ranged-choice", name: "Ranged Weapon",
          selectionEntries: [{
            id: "plague-pistol", name: "Plague pistol", type: "upgrade",
            profiles: [{ name: "Plague pistol", typeName: "Ranged Weapons" }]
          }]
        }]
      }]
    }],
    selectionEntryGroups: [{
      id: "specialists", name: "Specialists",
      selectionEntries: [{
        id: "blight-launcher-marine", name: "Plague Marine w/ blight launcher", type: "model",
        entryLinks: [{ id: "launcher-link", targetId: "blight-launcher", name: "Blight launcher" }]
      }]
    }]
  };
  const models = resolveModelEntries(unitPath, catalogueUnit);
  const championWeapon = models[0].selectionGroups[0].selectionGroups[0].options[0];
  assert.equal(championWeapon.profiles[0].name, "Plague pistol");
  const specialistWeapon = models[1].directOptions[0];
  const profileXml = p => '<profile name="' + p.name + '" typeName="' + p.typeName + '"/>';
  const championXml = serializeResolvedModel(models[0], {
    number: 1, selectedOptionIds: [championWeapon.entryId], renderProfile: profileXml
  });
  const specialistXml = serializeResolvedModel(models[1], {
    number: 1, selectedOptionIds: [specialistWeapon.entryId], renderProfile: profileXml
  });

  assert.match(championXml, /name="Plague Champion"/);
  assert.match(championXml, /name="Plague pistol"/);
  assert.match(championXml, /entryGroupId="dg-link::plague-marines::champion::wargear::ranged-choice"/);
  assert.ok(championXml.indexOf('name="Plague pistol"') > championXml.indexOf('name="Plague Champion"'));
  assert.doesNotMatch(championXml, /Blight launcher/);

  assert.match(specialistXml, /name="Plague Marine w\/ blight launcher"/);
  assert.match(specialistXml, /name="Blight launcher"/);
  assert.match(specialistXml, /entryGroupId="dg-link::plague-marines::specialists"/);
  assert.doesNotMatch(specialistXml, /Plague pistol/);
  assert.throws(() => serializeResolvedModel(models[0], { number: 0 }), /positive integer/);
});


test("structured ALN extraction preserves ALN unit, model-profile, weapon and platform structure", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><head><title>Test ALN list</title></head><body>
      <table><tr><td>
        <p class="nom">Guardian Defenders (10 + 1)</p>
        <p class="cout">90</p>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><cell/></tr>
            <tr><td>7</td><td>3</td><td>4+</td><td>1</td><td>7+</td><td>2</td><td>Gardiens Défenseurs</td></tr>
            <tr><td>7</td><td>3</td><td>4+/5++</td><td>2</td><td>7+</td><td>0</td><td>Plate-forme d'Arme Lourde</td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr><cell/><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr><td>Catapulte shuriken</td><td>18</td><td>2</td><td>3+</td><td>4</td><td>-1</td><td>1</td><td>Assaut</td></tr>
            <tr><td>Armes de mêlée</td><td>Mêlée</td><td>1</td><td>3+</td><td>3</td><td>0</td><td>1</td><cell/></tr>
            <tr><td>Canon shuriken</td><td>24</td><td>3</td><td>3+</td><td>6</td><td>-1</td><td>2</td><td>Touches Fatales</td></tr>
          </table></div>
        </div>
        <div class="options">
          Equipement : Shuriken catapult (10), Close combat weapon (10)<br/>
          Aptitudes : Fleet of Foot, Crewed Platform, Battle Focus<br/>
          Mots-clés : Aeldari, Explosives, Guardians, Guardian Defenders, Infantry, Battleline<br/>
          Mots-clés de faction : Asuryani
          <p class="figs">+ Heavy Weapon Platform Equipement : Shuriken cannon</p>
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Wraithguard (5)</p><p class="cout">145</p>
        <div class="profils">
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr><cell/><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr><td>Wraith cannon</td><td>18</td><td>1</td><td>4+</td><td>14</td><td>-4</td><td>D6+1</td><cell/></tr>
          </table></div>
        </div>
        <div class="options">Equipement : Wraith cannon (5), Close combat weapon (5)<br/>Mots-clés de faction : Asuryani</div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.title, "Test ALN list");
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 2);
  assert.equal(parsed.units[0].name, "Guardian Defenders");
  assert.equal(parsed.units[0].models, 11);
  assert.deepEqual(parsed.units[0].modelCounts, [10, 1]);
  assert.deepEqual(parsed.units[0].modelBreakdown.map(m => [m.name, m.count]), [
    ["Gardiens Défenseurs", 10],
    ["Plate-forme d'Arme Lourde", 1]
  ]);
  assert.equal(parsed.units[0].modelBreakdown[1].stats.InvSv, "5++");
  assert.equal(parsed.units[0].points, 90);
  assert.deepEqual(parsed.units[0].stats, { M:"7", T:"3", SV:"4+", W:"1", LD:"7+", OC:"2", InvSv:"" });
  assert.equal(parsed.units[0].weapons.length, 3);
  assert.equal(parsed.units[0].weapons[0].name, "Catapulte shuriken");
  assert.equal(parsed.units[0].weapons[0].weaponType, "ranged");
  assert.equal(parsed.units[0].weapons[1].weaponType, "melee");
  assert.deepEqual(parsed.units[0].modelEquipment, [
    {
      modelName:"Heavy Weapon Platform",
      equipment:"Shuriken cannon",
      items:[{ name:"Shuriken cannon", count:1 }]
    }
  ]);
  assert.deepEqual(parsed.units[0].equipmentItems, [
    { name:"Shuriken catapult", count:10 },
    { name:"Close combat weapon", count:10 }
  ]);
  assert.deepEqual(parsed.units[0].modelEquipment[0].items, [
    { name:"Shuriken cannon", count:1 }
  ]);
  assert.ok(parsed.units[0].abilities.includes("Crewed Platform"));
  assert.ok(parsed.units[0].keywords.includes("Battleline"));
  assert.equal(parsed.units[1].models, 5);
  assert.equal(parsed.units[1].weapons[0].name, "Wraith cannon");
  assert.equal(parsed.points, 235);
});


test("catalogue resolver retains profiles from linked model-specific wargear targets", () => {
  const { resolveModelEntries } = require("../catalogue-resolver");
  const unitPath = "dg-link::plague-marines";
  const unitEntry = {
    selectionEntries: [{
      id: "champion",
      name: "Plague Champion",
      type: "model",
      entryLinks: [{
        id: "pistol-link",
        targetId: "plague-pistol-target",
        name: "Plague pistol",
        type: "selectionEntry"
      }],
      selectionEntryGroups: [{
        id: "champion-wargear",
        name: "Wargear",
        selectionEntries: [{
          id: "launcher-choice",
          name: "Blight launcher option",
          type: "upgrade",
          entryLinks: [{
            id: "launcher-link",
            targetId: "blight-launcher-target",
            name: "Blight launcher",
            type: "selectionEntry"
          }]
        }]
      }]
    }]
  };
  const catalogue = {
    sharedSelectionEntries: [
      {
        id: "plague-pistol-target",
        name: "Plague pistol",
        profiles: [{ name: "Plague pistol", typeName: "Ranged Weapons" }]
      },
      {
        id: "blight-launcher-target",
        name: "Blight launcher",
        profiles: [{ name: "Blight launcher", typeName: "Ranged Weapons" }]
      }
    ]
  };
  const models = resolveModelEntries(unitPath, unitEntry, [catalogue]);
  assert.equal(models[0].directOptions[0].profiles[0].name, "Plague pistol");
  const grouped = models[0].selectionGroups[0].options[0];
  assert.equal(grouped.profiles[0].name, "Blight launcher");
  assert.equal(grouped.from, "group");
  assert.match(grouped.entryId, /launcher-link::blight-launcher-target$/);

  const { serializeResolvedModel } = require("../death-guard-xml");
  const xml = serializeResolvedModel(models[0], {
    number: 1,
    selectedOptionIds: [models[0].directOptions[0].entryId, grouped.entryId],
    renderProfile: profile => '<profile name="' + profile.name + '"/>'
  });
  assert.match(xml, /<profile name="Plague pistol"\/>/);
  assert.match(xml, /<profile name="Blight launcher"\/>/);
  assert.match(xml, /entryGroupId="dg-link::plague-marines::champion::champion-wargear"/);
});


test("live-shaped ALN Aeldari roster parses all seven units, 805 points and 31 models", () => {
  const { extractAlnListJson } = require("../converter");
  const cards = [
    { name:"Avatar of Khaine", points:250, models:1 },
    { name:"Kharseth", points:80, models:1 },
    { name:"Autarch", points:70, models:1 },
    {
      name:"Guardian Defenders", points:90, models:11, count:"10 + 1",
      profiles:[["7","3","4+","1","7+","2","Gardiens Défenseurs"],["7","3","4+","2","7+","0","Plate-forme d'Arme Lourde"]],
      platform:"Heavy Weapon Platform", platformEquipment:"Shuriken cannon"
    },
    {
      name:"Storm Guardians", points:100, models:11, count:"10 + 1",
      profiles:[["7","3","4+","1","7+","2","Gardiens de Choc"],["7","3","4+","2","7+","0","Plateforme écailles de serpent"]],
      platform:"Serpent's scale platform", platformEquipment:"Serpent shield"
    },
    { name:"Wraithguard", points:145, models:5, count:"5" },
    { name:"Starfangs", points:70, models:1 }
  ];
  const cardsHtml = cards.map(card => {
    const profiles = card.profiles || [["7","3","4+","1","7+","2",""]];
    const statRows = profiles.map(values =>
      "<tr>" + values.map(value => "<td>" + value + "</td>").join("") + "</tr>"
    ).join("");
    const platform = card.platform
      ? '<p class="figs">+ ' + card.platform + ' Equipement : ' + card.platformEquipment + '</p>'
      : "";
    return '<table><tr><td>' +
      '<p class="nom">' + card.name + (card.count ? " (" + card.count + ")" : "") + '</p>' +
      '<p class="cout">' + card.points + '</p>' +
      '<div class="profils"><div class="cont-profil type-profil-1"><table class="profil">' +
      '<tr><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>' +
      statRows +
      '</table></div><div class="cont-profil type-profil-4"><table class="profil">' +
      '<tr><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>' +
      '<tr><td>Test weapon</td><td>24</td><td>2</td><td>3+</td><td>4</td><td>-1</td><td>1</td><td>Assaut</td></tr>' +
      '</table></div></div>' +
      '<div class="options"><p>Equipement : Test weapon</p><p>Aptitudes : Battle Focus</p>' +
      '<p>Mots-clés : Aeldari, Infantry</p><p>Mots-clés de faction : Asuryani</p>' + platform + '</div>' +
      '</td></tr></table>';
  }).join("");
  const parsed = extractAlnListJson('<html><head><title>Aeldari : Aldari aln par Amalia</title></head><body>' + cardsHtml + '</body></html>');

  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 7);
  assert.equal(parsed.points, 805);
  assert.equal(parsed.units.reduce((sum, item) => sum + item.models, 0), 31);
  assert.deepEqual(parsed.units.map(item => item.name), cards.map(item => item.name));
  assert.deepEqual(parsed.units.slice(3, 5).map(item => item.modelCounts), [[10, 1], [10, 1]]);
  assert.deepEqual(parsed.units[3].modelEquipment, [
    {
      modelName:"Heavy Weapon Platform",
      equipment:"Shuriken cannon",
      items:[{ name:"Shuriken cannon", count:1 }]
    }
  ]);
  assert.deepEqual(parsed.units[4].modelEquipment, [
    {
      modelName:"Serpent's scale platform",
      equipment:"Serpent shield",
      items:[{ name:"Serpent shield", count:1 }]
    }
  ]);
});


test("ALN parser preserves French leader marker, untabbed model equipment and enhancements", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <p class="nom">Cérastes (10)</p><p class="cout">90</p>
        <div class="profils"><div class="cont-profil type-profil-4"><table class="profil">
          <tr><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
          <tr><td>Pistolet éclateur</td><td>12</td><td>1</td><td>3+</td><td>2</td><td>0</td><td>1</td><td>Assaut</td></tr>
        </table></div></div>
        <div class="options">
          Equipement<p> : Pistolet éclateur (9)</p>
          Aptitudes<p> : Pas d'Échappatoire</p>
          Mots-clés<p> : Aeldari, Cérastes</p>
          Mots-clés de faction<p> : Drukhari</p>
          <p class="figs">Hekatrix Equipement : Pistolet disloqueur, Arme énergétique</p>
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Meneur : Succube</p><p class="cout">70</p>
        <div class="options">
          Equipement : Vouge d'Archite et Neurocide<br/>
          Aptitudes : Tempête de Lames<br/>
          Mots-clés : Aeldari, Personnage, Succube<br/>
          Mots-clés de faction : Drukhari<br/>
          Optimisations : [Massacre d'Exhibition] Périapte des tourments
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 2);
  assert.equal(parsed.units[0].modelEquipment[0].modelName, "Hekatrix");
  assert.equal(parsed.units[0].modelEquipment[0].equipment, "Pistolet disloqueur, Arme énergétique");
  assert.equal(parsed.units[1].name, "Succube");
  assert.equal(parsed.units[1].sourceName, "Meneur : Succube");
  assert.equal(parsed.units[1].isLeader, true);
  assert.equal(parsed.units[1].roleLabel, "Meneur");
  assert.deepEqual(parsed.units[1].enhancements, ["[Massacre d'Exhibition] Périapte des tourments"]);
});


test("Death Guard ALN headings preserve Warlord, [2X] duplicates, Plague Champion and attached leader", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <p class="nom">[Seigneur de Guerre] Seigneur de la Virulence</p><p class="cout">130</p>
        <div class="options">
          Equipement : Gerbe-peste jumelé, Gantelet de la Peste lourd<br/>
          Aptitudes : Aura Virulente, Frappe en Profondeur<br/>
          Mots-clés : Chaos, Infanterie, Personnage<br/>
          Mots-clés de faction : Death Guard<br/>
          Optimisations : [Marteau de Mortarion] Vrilles-Effluves
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">[2X] Rhino du Chaos</p><p class="cout">85</p>
        <div class="options">Equipement : Combi-Bolter de la Peste, Lanceur Havoc<br/>Mots-clés de faction : Death Guard</div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Marines de la Peste (10)</p><p class="cout">190</p>
        <div class="profils"><div class="cont-profil type-profil-4"><table class="profil">
          <tr><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
          <tr><td>Fuseur</td><td>12</td><td>1</td><td>3+</td><td>9</td><td>-4</td><td>D6</td><td>Fusion 2</td></tr>
        </table></div></div>
        <div class="options">
          Equipement<p> : Fuseur, Couteau de la Peste (9)</p>
          Aptitudes<p> : Imprégné des Bienfaits de Nurgle</p>
          Mots-clés<p> : Chaos, Infanterie, Ligne</p>
          Mots-clés de faction<p> : Death Guard</p>
          <p class="figs">Champion de la Peste Equipement : Fusil à plasma, Couteaux de la Peste, Gantelet énergétique</p>
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Meneur : Corrupteur Nidoreux</p><p class="cout">65</p>
        <div class="options">Equipement : Lance à Peste, Arme de corps à corps<br/>Mots-clés de faction : Death Guard</div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length, 5);
  assert.equal(parsed.points, 555);
  assert.equal(parsed.units[0].name, "Seigneur de la Virulence");
  assert.equal(parsed.units[0].isWarlord, true);
  assert.equal(parsed.units[0].warlordLabel, "Seigneur de Guerre");
  assert.equal(parsed.units[0].enhancements[0], "[Marteau de Mortarion] Vrilles-Effluves");
  assert.equal(parsed.units[1].name, "Rhino du Chaos");
  assert.equal(parsed.units[1].copies, 2);
  assert.equal(parsed.units[2].name, "Rhino du Chaos");
  assert.equal(parsed.units[3].name, "Marines de la Peste");
  assert.equal(parsed.units[3].models, 10);
  assert.equal(parsed.units[3].modelEquipment[0].modelName, "Champion de la Peste");
  assert.deepEqual(parsed.units[3].equipmentItems, [
    { name:"Fuseur", count:1 },
    { name:"Couteau de la Peste", count:9 }
  ]);
  assert.deepEqual(parsed.units[3].modelEquipment[0].items, [
    { name:"Fusil à plasma", count:1 },
    { name:"Couteaux de la Peste", count:1 },
    { name:"Gantelet énergétique", count:1 }
  ]);
  assert.equal(parsed.units[4].name, "Corrupteur Nidoreux");
  assert.equal(parsed.units[4].isLeader, true);
});


test("ALN headings recognize Warlord, leader and support prefixes", () => {
  const html = `
    <html><body>
      <table><tr><td>
        <p class="nom">Meneur : [Seigneur de Guerre] Typhus</p>
        <p class="cout">100</p>
        <div class="options">Equipement : Bâton de Typhus<br/>Mots-clés de faction : Death Guard</div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">[Seigneur de Guerre] Meneur : Lord of Contagion</p>
        <p class="cout">120</p>
        <div class="options">Equipement : Manreaper<br/>Mots-clés de faction : Death Guard</div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Appui : Plasmancien</p>
        <p class="cout">55</p>
        <div class="options">Equipement : Lance plasmique<br/>Mots-clés de faction : Nécrons</div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.units.length, 3);
  assert.deepEqual(parsed.units.map(unit => unit.name), ["Typhus", "Lord of Contagion", "Plasmancien"]);
  assert.ok(parsed.units.slice(0,2).every(unit => unit.isLeader && unit.roleLabel === "Meneur"));
  assert.ok(parsed.units.slice(0,2).every(unit => unit.isWarlord && unit.warlordLabel === "Seigneur de Guerre"));
  assert.equal(parsed.units[2].isSupport, true);
  assert.equal(parsed.units[2].isLeader, false);
  assert.equal(parsed.units[2].roleLabel, "Appui");
});


test("catalogue resolver finds linked equipment profiles inside nested shared entry groups", () => {
  const { findCatalogueEntry, resolveModelEntries } = require("../catalogue-resolver");
  const nestedCatalogue = {
    sharedSelectionEntryGroups: [{
      id: "shared-weapons-group",
      name: "Shared ranged weapons",
      selectionEntryGroups: [{
        id: "pistols",
        name: "Pistols",
        selectionEntries: [{
          id: "nested-plague-pistol",
          name: "Plague pistol",
          profiles: [{ name: "Plague pistol", typeName: "Ranged Weapons" }]
        }]
      }]
    }]
  };
  const entry = findCatalogueEntry([nestedCatalogue], "nested-plague-pistol");
  assert.equal(entry.name, "Plague pistol");

  const unit = {
    selectionEntries: [{
      id: "champion",
      name: "Plague Champion",
      type: "model",
      entryLinks: [{
        id: "pistol-link",
        targetId: "nested-plague-pistol",
        name: "Plague pistol",
        type: "selectionEntry"
      }]
    }]
  };
  const models = resolveModelEntries("dg-link::plague-marines", unit, [nestedCatalogue]);
  assert.equal(models[0].directOptions[0].profiles[0].name, "Plague pistol");
});


test("Death Guard ALN weapon rows preserve N/A hit values and variable attack/damage dice", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body><table><tr><td>
      <p class="nom">Seigneur de la Virulence</p><p class="cout">130</p>
      <div class="profils"><div class="cont-profil type-profil-4"><table class="profil">
        <tr><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
        <tr><td>Gerbe-peste jumelé</td><td>12</td><td>D6</td><td>N/A</td><td>5</td><td>-1</td><td>1</td><td>Anti-Infanterie 2+, Ignore Le Couvert, Torrent, Jumelé</td></tr>
        <tr><td>Gantelet de la Peste lourd</td><td>Mêlée</td><td>5</td><td>2+</td><td>8</td><td>-2</td><td>2</td><td>Touches Fatales</td></tr>
      </table></div></div>
      <div class="options">Equipement : Gerbe-peste jumelé, Gantelet de la Peste lourd<br/>Mots-clés de faction : Death Guard</div>
    </td></tr></table></body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length, 1);
  assert.equal(parsed.units[0].weapons.length, 2);
  assert.deepEqual(parsed.units[0].weapons[0], {
    name:"Gerbe-peste jumelé",
    Range:"12",
    A:"D6",
    BSWS:"N/A",
    S:"5",
    AP:"-1",
    D:"1",
    Keywords:"Anti-Infanterie 2+, Ignore Le Couvert, Torrent, Jumelé",
    weaponType:"ranged"
  });
  assert.equal(parsed.units[0].weapons[1].Range, "Mêlée");
  assert.equal(parsed.units[0].weapons[1].weaponType, "melee");
  assert.ok(parsed.units[0].warnings.includes("Aucun profil de caractéristiques n'a été détecté."));
});


test("BattleScribe XML catalogue pack resolves composite paths, model groups and linked weapon profiles", () => {
  const { parseCataloguePack } = require("../catalogue-xml");
  const { resolveTopLevelEntry, resolveModelEntries } = require("../catalogue-resolver");
  const { serializeResolvedModel } = require("../death-guard-xml");

  const rootXml = [
    '<?xml version="1.0"?>',
    '<catalogue id="root-cat" name="Death Guard" revision="1" gameSystemId="sys-352e-adc2-7639-d610" library="false">',
    '<entryLinks>',
    '<entryLink id="root-plague-link" name="Plague Marines" targetId="plague-marines" type="selectionEntry"/>',
    '</entryLinks>',
    '</catalogue>'
  ].join("");

  const libraryXml = [
    '<?xml version="1.0"?>',
    '<catalogue id="dg-library" name="Death Guard Library" revision="1" gameSystemId="sys-352e-adc2-7639-d610" library="true">',
    '<selectionEntries>',
    '<selectionEntry id="plague-marines" name="Plague Marines" type="unit">',
    '<profiles>',
    '<profile id="unit-ability" name="Infused with the Blessings of Nurgle" typeName="Abilities"><characteristics><characteristic name="Description">This prose must not be imported.</characteristic></characteristics></profile>',
    '</profiles>',
    '<selectionEntryGroups><selectionEntryGroup id="models" name="Models">',
    '<selectionEntries>',
    '<selectionEntry id="champion" name="Plague Champion" type="model">',
    '<profiles><profile id="champion-unit" name="Plague Champion" typeName="Unit"><characteristics><characteristic name="M">5"</characteristic><characteristic name="T">6</characteristic></characteristics></profile></profiles>',
    '<selectionEntryGroups><selectionEntryGroup id="champion-wargear" name="Wargear">',
    '<selectionEntryGroups><selectionEntryGroup id="ranged-choice" name="Ranged weapon">',
    '<selectionEntries><selectionEntry id="pistol-choice" name="Plague pistol choice" type="upgrade">',
    '<entryLinks><entryLink id="pistol-link" name="Plague pistol" targetId="plague-pistol" type="selectionEntry"/></entryLinks>',
    '</selectionEntry></selectionEntries>',
    '</selectionEntryGroup></selectionEntryGroups>',
    '</selectionEntryGroup></selectionEntryGroups>',
    '</selectionEntry>',
    '<selectionEntry id="plague-marine" name="Plague Marine" type="model">',
    '<profiles><profile id="marine-unit" name="Plague Marine" typeName="Unit"><characteristics><characteristic name="M">5"</characteristic><characteristic name="T">6</characteristic></characteristics></profile></profiles>',
    '<entryLinks><entryLink id="knives-link" name="Plague knives" targetId="plague-knives" type="selectionEntry"/></entryLinks>',
    '</selectionEntry>',
    '</selectionEntries></selectionEntryGroup></selectionEntryGroups>',
    '</selectionEntry>',
    '</selectionEntries>',
    '<sharedSelectionEntries>',
    '<selectionEntry id="plague-pistol" name="Plague pistol" type="upgrade">',
    '<profiles><profile id="pistol-profile" name="Plague pistol" typeId="weapon-profile-type" typeName="Ranged Weapons"><characteristics><characteristic name="Range" typeId="range">12"</characteristic><characteristic name="A" typeId="attacks">1</characteristic><characteristic name="BS">3+</characteristic><characteristic name="S">4</characteristic><characteristic name="AP">0</characteristic><characteristic name="D">1</characteristic><characteristic name="Keywords">Pistol</characteristic></characteristics></profile></profiles>',
    '</selectionEntry>',
    '<selectionEntry id="plague-knives" name="Plague knives" type="upgrade">',
    '<profiles><profile id="knives-profile" name="Plague knives" typeName="Melee Weapons"><characteristics><characteristic name="Range">Melee</characteristic><characteristic name="A">3</characteristic><characteristic name="WS">3+</characteristic><characteristic name="S">4</characteristic><characteristic name="AP">0</characteristic><characteristic name="D">1</characteristic></characteristics></profile></profiles>',
    '</selectionEntry>',
    '</sharedSelectionEntries>',
    '</catalogue>'
  ].join("");

  const gameSystemXml = [
    '<?xml version="1.0"?>',
    '<gameSystem id="sys-352e-adc2-7639-d610" name="Warhammer 40,000 11th Edition" revision="10602">',
    '<costTypes><costType id="points-cost" name="pts" hidden="false"/></costTypes>',
    '<profileTypes>',
    '<profileType id="unit-profile-type" name="Unit"><characteristicTypes><characteristicType id="move" name="M"/><characteristicType id="toughness" name="T"/><characteristicType id="save" name="Sv"/><characteristicType id="wounds" name="W"/><characteristicType id="leadership" name="LD"/><characteristicType id="objective" name="OC"/><characteristicType id="invulnerable" name="InSv"/></characteristicTypes></profileType>',
    '<profileType id="weapon-profile-type" name="Ranged Weapons"><characteristicTypes><characteristicType id="range" name="Range"/><characteristicType id="attacks" name="A"/></characteristicTypes></profileType>',
    '</profileTypes>',
    '<categoryEntries><categoryEntry id="warlord-category" name="Warlord" hidden="false"/></categoryEntries>',
    '<forceEntries><forceEntry id="army-roster-force" name="Army Roster"><categoryLinks><categoryLink id="battleline-link" name="Battleline" targetId="battleline-category" primary="true"/></categoryLinks></forceEntry></forceEntries></gameSystem>'
  ].join("");
  const pack = parseCataloguePack({ rootXml, libraryXmls:[libraryXml], gameSystemXml });
  assert.equal(pack.gameSystemId, "sys-352e-adc2-7639-d610");
  assert.equal(pack.gameSystem.profileTypes.Unit.id, "unit-profile-type");
  assert.equal(pack.gameSystem.profileTypes.Unit.characteristics.M, "move");
  assert.equal(pack.gameSystem.profileTypes["Ranged Weapons"].characteristics.A, "attacks");
  assert.equal(pack.costTypes[0].id, "points-cost");
  assert.equal(pack.forceEntries[0].id, "army-roster-force");
  assert.equal(pack.forceEntries[0].categoryLinks[0].targetId, "battleline-category");
  assert.equal(pack.categoryEntries[0].name, "Warlord");
  const resolvedUnit = resolveTopLevelEntry(pack.rootCatalogue, pack.catalogues, "Plague Marines");
  assert.equal(resolvedUnit.entryId, "root-plague-link::plague-marines");
  assert.equal(resolvedUnit.target.name, "Plague Marines");
  assert.deepEqual(resolvedUnit.target.profiles, [{
    id:"unit-ability",
    name:"Infused with the Blessings of Nurgle",
    typeName:"Abilities",
    characteristics:{},
    characteristicTypeIds:{}
  }]);

  const models = resolveModelEntries(resolvedUnit.entryId, resolvedUnit.target, pack.catalogues);
  assert.equal(models.length, 2);
  assert.equal(models[0].name, "Plague Champion");
  assert.equal(models[1].name, "Plague Marine");
  assert.deepEqual(models[0].profiles.map(profile => profile.typeName), ["Unit"]);

  const pistol = models[0].selectionGroups[0].selectionGroups[0].options[0];
  assert.equal(pistol.entryId, "root-plague-link::plague-marines::models::champion::champion-wargear::pistol-link::plague-pistol");
  assert.equal(pistol.entryGroupId, "root-plague-link::plague-marines::models::champion::champion-wargear::ranged-choice");
  assert.equal(pistol.profiles[0].name, "Plague pistol");
  assert.equal(pistol.profiles[0].typeId, "weapon-profile-type");
  assert.deepEqual(pistol.profiles[0].characteristicTypeIds, { Range:"range", A:"attacks" });
  const xml = serializeResolvedModel(models[0], {
    number:1,
    selectedOptionIds:[pistol.entryId],
    renderProfile:profile => '<profile name="' + profile.name + '" typeName="' + profile.typeName + '"/>'
  });
  assert.match(xml, /name="Plague Champion"/);
  assert.match(xml, /name="Plague pistol"/);
  assert.doesNotMatch(xml, /This prose must not be imported/);

  assert.equal(models[1].directOptions[0].entryId, "root-plague-link::plague-marines::models::plague-marine::knives-link::plague-knives");
  assert.equal(models[1].directOptions[0].profiles[0].name, "Plague knives");
  assert.equal(models[1].directOptions[0].type, "upgrade");
});

test("BattleScribe XML catalogue pack rejects mismatched game systems and invalid root documents", () => {
  const { parseCataloguePack, parseCatalogueXml } = require("../catalogue-xml");
  const rootXml = '<catalogue id="root" name="Root" gameSystemId="system-a" library="false"/>';
  const wrongLibrary = '<catalogue id="library" name="Library" gameSystemId="system-b" library="true"/>';
  assert.throws(() => parseCataloguePack({ rootXml, libraryXmls:[wrongLibrary] }), /different game systems/);
  assert.throws(() => parseCatalogueXml("<notCatalogue/>"), /Expected a BattleScribe/);
  assert.throws(() => parseCatalogueXml(""), /non-empty string/);
});


test("BattleScribe XML pack rejects a mismatched game-system file", () => {
  const { parseCataloguePack } = require("../catalogue-xml");
  const rootXml = '<catalogue id="root" name="Root" gameSystemId="system-a" library="false"/>';
  const gameSystemXml = '<gameSystem id="system-b" name="Other" revision="1"/>';
  assert.throws(() => parseCataloguePack({ rootXml, gameSystemXml }), /does not match the catalogue pack/);
});


test("ALN equipment matcher resolves explicit French aliases and rejects ambiguity", () => {
  const { matchModelEquipmentOptions, normalizeCatalogueName } = require("../catalogue-resolver");
  const model = {
    directOptions: [{ name:"Plague knives", entryId:"knives-option" }],
    selectionGroups: [{
      options: [{ name:"Plague pistol", entryId:"pistol-option" }],
      selectionGroups: [{
        options: [
          { name:"Bolt pistol", entryId:"bolt-a" },
          { name:"Bolt pistol", entryId:"bolt-b" }
        ]
      }]
    }]
  };
  const result = matchModelEquipmentOptions(model, [
    { name:"Couteaux de la Peste", count:8 },
    { name:"Couteaux de la Peste", count:1 },
    { name:"Plague pistol", count:1 },
    { name:"Bolt pistol", count:1 },
    { name:"Unmatched ALN weapon", count:1 }
  ], { "Couteaux de la Peste":"Plague knives" });

  assert.deepEqual(result.selectedOptionIds, ["knives-option", "pistol-option"]);
  assert.deepEqual(result.selectedOptionCounts, { "knives-option":9, "pistol-option":1 });
  assert.deepEqual(result.matches.map(match=>[match.sourceName,match.option.name,match.count]), [
    ["Couteaux de la Peste","Plague knives",8],
    ["Couteaux de la Peste","Plague knives",1],
    ["Plague pistol","Plague pistol",1]
  ]);
  assert.deepEqual(result.ambiguous, [{
    sourceName:"Bolt pistol",
    candidateEntryIds:["bolt-a","bolt-b"]
  }]);
  assert.deepEqual(result.unmatched, ["Unmatched ALN weapon"]);

  const { serializeResolvedModel } = require("../death-guard-xml");
  const modelXml = serializeResolvedModel({
    name:"Plague Marine", entryId:"unit::model", directOptions:model.directOptions, selectionGroups:model.selectionGroups
  }, {
    number:1,
    selectedOptionIds:result.selectedOptionIds,
    selectedOptionCounts:result.selectedOptionCounts
  });
  assert.match(modelXml, /name="Plague knives"[^>]*number="9"/);
  assert.match(modelXml, /name="Plague pistol"[^>]*number="1"/);
  assert.equal(normalizeCatalogueName("Couteaux de la Peste"), "couteaux de la peste");
});


test("ALN unit loadout resolver assigns explicit Champion gear and counted squad gear to separate model groups", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const { serializeResolvedModel } = require("../death-guard-xml");
  const models = [
    {
      name:"Plague Champion",
      entryId:"unit::champion",
      directOptions:[
        { name:"Plague pistol", entryId:"unit::champion::pistol", profiles:[{name:"Plague pistol",typeName:"Ranged Weapons"}] },
        { name:"Plague knives", entryId:"unit::champion::knives", profiles:[{name:"Plague knives",typeName:"Melee Weapons"}] }
      ],
      selectionGroups:[]
    },
    {
      name:"Plague Marine",
      entryId:"unit::marine",
      directOptions:[{ name:"Plague knives", entryId:"unit::marine::knives", profiles:[{name:"Plague knives",typeName:"Melee Weapons"}] }],
      selectionGroups:[]
    }
  ];
  const alnUnit = {
    name:"Marines de la Peste",
    models:10,
    modelBreakdown:[
      { name:"Plague Champion", count:1 },
      { name:"Plague Marine", count:9 }
    ],
    equipmentItems:[{ name:"Couteaux de la Peste", count:9 }],
    modelEquipment:[{
      modelName:"Champion de la Peste",
      items:[
        { name:"Pistolet à plasma", count:1 },
        { name:"Couteaux de la Peste", count:1 }
      ]
    }]
  };
  const loadout = resolveAlnModelLoadout(models,alnUnit,{
    modelAliases:{ "Champion de la Peste":"Plague Champion" },
    equipmentAliases:{
      "Couteaux de la Peste":"Plague knives",
      "Pistolet à plasma":"Plague pistol"
    }
  });

  assert.equal(loadout.ready,true);
  assert.deepEqual(loadout.models.map(item=>[item.model.name,item.number]),[
    ["Plague Champion",1],
    ["Plague Marine",9]
  ]);
  assert.deepEqual(loadout.models[0].selectedOptionCounts,{"unit::champion::pistol":1,"unit::champion::knives":1});
  assert.deepEqual(loadout.models[1].selectedOptionCounts,{"unit::marine::knives":9});

  const championXml = serializeResolvedModel(loadout.models[0].model,{
    number:loadout.models[0].number,
    selectedOptionIds:loadout.models[0].selectedOptionIds,
    selectedOptionCounts:loadout.models[0].selectedOptionCounts,
    renderProfile:profile=>'<profile name="' + profile.name + '"/>'
  });
  const marinesXml = serializeResolvedModel(loadout.models[1].model,{
    number:loadout.models[1].number,
    selectedOptionIds:loadout.models[1].selectedOptionIds,
    selectedOptionCounts:loadout.models[1].selectedOptionCounts,
    renderProfile:profile=>'<profile name="' + profile.name + '"/>'
  });
  assert.match(championXml,/name="Plague pistol"[^>]*number="1"/);
  assert.match(championXml,/name="Plague knives"[^>]*number="1"/);
  assert.match(marinesXml,/name="Plague knives"[^>]*number="9"/);
  assert.doesNotMatch(marinesXml,/Plague pistol/);
});


test("ALN Plague Marine cards split Wargear 3 choices while preserving Champion equipment", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const models = [
    {
      name:"Plague Champion",
      entryId:"unit::champion",
      entryGroupId:"unit::models",
      entryGroupConstraints:[
        { field:"selections", scope:"parent", type:"min", value:5 },
        { field:"selections", scope:"parent", type:"max", value:10 }
      ],
      selectionGroups:[
        {
          name:"Wargear 1",
          entryGroupId:"champion::wargear-1",
          constraints:minMax,
          options:[{
            name:"Plasma gun",
            entryId:"champion::plasma-gun",
            entryGroupId:"champion::wargear-1",
            parentOptionId:"champion::plasma-gun-parent"
          }]
        },
        {
          name:"Wargear 2",
          entryGroupId:"champion::wargear-2",
          constraints:minMax,
          options:[{
            name:"Power fist",
            entryId:"champion::power-fist",
            entryGroupId:"champion::wargear-2",
            parentOptionId:"champion::power-fist-parent"
          }]
        }
      ],
      directOptions:[]
    },
    {
      name:"Plague Marine",
      entryId:"unit::marine",
      entryGroupId:"unit::models",
      entryGroupConstraints:[
        { field:"selections", scope:"parent", type:"min", value:5 },
        { field:"selections", scope:"parent", type:"max", value:10 }
      ],
      selectionGroups:[
        {
          name:"Wargear 3",
          entryGroupId:"marine::wargear-3",
          constraints:minMax,
          options:[
            {
              name:"Boltgun",
              entryId:"marine::boltgun",
              entryGroupId:"marine::wargear-3",
              parentOptionId:"marine::boltgun-parent"
            },
            {
              name:"Blight launcher",
              entryId:"marine::blight-launcher",
              entryGroupId:"marine::wargear-3",
              parentOptionId:"marine::blight-launcher-parent"
            }
          ]
        },
        {
          name:"Wargear 4",
          entryGroupId:"marine::wargear-4",
          constraints:minMax,
          options:[{
            name:"Plague knives",
            entryId:"marine::plague-knives",
            entryGroupId:"marine::wargear-4",
            parentOptionId:"marine::plague-knives-parent"
          }]
        }
      ],
      directOptions:[]
    }
  ];
  const alnUnit = {
    name:"Marines de la Peste",
    models:5,
    modelBreakdown:[
      { name:"Champion de la Peste", count:1 },
      { name:"Marines de la Peste", count:4 }
    ],
    equipmentItems:[
      { name:"Bolter de la Peste", count:3 },
      { name:"Lance-peste", count:1 },
      { name:"Couteau de la Peste", count:4 }
    ],
    modelEquipment:[{
      modelName:"Champion de la Peste",
      items:[
        { name:"Fusil à plasma", count:1 },
        { name:"Gantelet énergétique", count:1 }
      ]
    }]
  };
  const loadout = resolveAlnModelLoadout(models,alnUnit,{
    modelAliases:{
      "Champion de la Peste":"Plague Champion",
      "Marines de la Peste":"Plague Marine"
    },
    equipmentAliases:{
      "Bolter de la Peste":"Boltgun",
      "Lance-peste":"Blight launcher",
      "Couteau de la Peste":"Plague knives",
      "Fusil à plasma":"Plasma gun",
      "Gantelet énergétique":"Power fist"
    }
  });

  assert.equal(loadout.ready,true);
  assert.deepEqual(loadout.models.map(item=>[item.model.name,item.number]),[
    ["Plague Champion",1],
    ["Plague Marine",3],
    ["Plague Marine",1]
  ]);
  assert.deepEqual(loadout.models[0].selectedOptionCounts,{
    "champion::plasma-gun":1,
    "champion::power-fist":1
  });
  assert.deepEqual(loadout.models[1].selectedOptionCounts,{
    "marine::boltgun":3,
    "marine::plague-knives":3
  });
  assert.deepEqual(loadout.models[2].selectedOptionCounts,{
    "marine::blight-launcher":1,
    "marine::plague-knives":1
  });
});


test("ALN Chaos Rhino additional combi-bolter preserves the two-weapon catalogue choice", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const doubleCount = [
    { field:"selections", scope:"parent", type:"min", value:2 },
    { field:"selections", scope:"parent", type:"max", value:2 }
  ];
  const model = {
    name:"Chaos Rhino",
    entryId:"unit::rhino",
    entryGroupId:"unit::models",
    entryGroupConstraints:minMax,
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:"rhino::wargear-1",
        constraints:minMax,
        options:[{
          name:"Armoured tracks",
          entryId:"rhino::armoured-tracks",
          entryGroupId:"rhino::wargear-1",
          parentOptionId:"rhino::tracks-parent"
        }]
      },
      {
        name:"Wargear 2",
        entryGroupId:"rhino::wargear-2",
        constraints:minMax,
        options:[
          {
            name:"Combi-bolter",
            entryId:"rhino::combi-bolter-base",
            entryGroupId:"rhino::wargear-2",
            parentOptionId:"rhino::base-parent",
            linkConstraints:minMax
          },
          {
            name:"Combi-bolter",
            entryId:"rhino::combi-bolter-one-havoc",
            entryGroupId:"rhino::wargear-2",
            parentOptionId:"rhino::one-havoc-parent",
            linkConstraints:minMax
          },
          {
            name:"Havoc launcher",
            entryId:"rhino::havoc-one-havoc",
            entryGroupId:"rhino::wargear-2",
            parentOptionId:"rhino::one-havoc-parent",
            linkConstraints:minMax
          },
          {
            name:"Combi-bolter",
            entryId:"rhino::combi-bolter-double",
            entryGroupId:"rhino::wargear-2",
            parentOptionId:"rhino::double-parent",
            linkConstraints:doubleCount
          },
          {
            name:"Combi-bolter",
            entryId:"rhino::combi-bolter-double-havoc",
            entryGroupId:"rhino::wargear-2",
            parentOptionId:"rhino::double-havoc-parent",
            linkConstraints:doubleCount
          },
          {
            name:"Havoc launcher",
            entryId:"rhino::havoc-double-havoc",
            entryGroupId:"rhino::wargear-2",
            parentOptionId:"rhino::double-havoc-parent",
            linkConstraints:minMax
          }
        ]
      }
    ]
  };
  const options = {
    modelAliases:{ "Rhino du Chaos":"Chaos Rhino" },
    equipmentAliases:{
      "Combi-Bolter de la Peste":"Combi-bolter",
      "Combi-Bolter de la Peste additionnel":"Combi-bolter",
      "Lanceur Havoc":"Havoc launcher",
      "Chenilles blindées":"Armoured tracks"
    },
    equipmentCountMinimums:{
      "Combi-Bolter de la Peste additionnel":2
    }
  };
  function resolve(items) {
    return resolveAlnModelLoadout([model],{
      name:"Rhino du Chaos",
      models:1,
      modelBreakdown:[{ name:"Rhino du Chaos", count:1 }],
      equipmentItems:items,
      modelEquipment:[]
    },options);
  }
  const additionalOnly = resolve([
    { name:"Combi-Bolter de la Peste additionnel", count:1 },
    { name:"Lanceur Havoc", count:1 },
    { name:"Chenilles blindées", count:1 }
  ]);
  assert.equal(additionalOnly.ready,true);
  assert.deepEqual(additionalOnly.models[0].selectedOptionCounts,{
    "rhino::combi-bolter-double-havoc":2,
    "rhino::havoc-double-havoc":1,
    "rhino::armoured-tracks":1
  });

  const baseAndAdditional = resolve([
    { name:"Combi-Bolter de la Peste", count:1 },
    { name:"Combi-Bolter de la Peste additionnel", count:1 },
    { name:"Lanceur Havoc", count:1 },
    { name:"Chenilles blindées", count:1 }
  ]);
  assert.equal(baseAndAdditional.ready,true);
  assert.deepEqual(baseAndAdditional.models[0].selectedOptionCounts,{
    "rhino::combi-bolter-double-havoc":2,
    "rhino::havoc-double-havoc":1,
    "rhino::armoured-tracks":1
  });

  const baseOnly = resolve([
    { name:"Combi-Bolter de la Peste", count:1 },
    { name:"Lanceur Havoc", count:1 },
    { name:"Chenilles blindées", count:1 }
  ]);
  assert.equal(baseOnly.ready,true);
  assert.deepEqual(baseOnly.models[0].selectedOptionCounts,{
    "rhino::combi-bolter-one-havoc":1,
    "rhino::havoc-one-havoc":1,
    "rhino::armoured-tracks":1
  });
});


test("Deathshroud ALN loadout resolves the Champion's double gauntlet and the squad's two standard models", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const models = [
    {
      name:"Deathshroud Champion",
      entryId:"unit::champion",
      entryGroupId:"unit::models",
      entryGroupConstraints:[
        { field:"selections", scope:"parent", type:"min", value:3 },
        { field:"selections", scope:"parent", type:"max", value:6 }
      ],
      directOptions:[],
      selectionGroups:[
        {
          name:"Wargear 1",
          entryGroupId:"champion::wargear-1",
          constraints:minMax,
          options:[{
            name:"Icon of Despair (Aura)",
            entryId:"champion::icon",
            entryGroupId:"champion::wargear-1",
            parentOptionId:"champion::icon-parent",
            linkConstraints:minMax
          }]
        },
        {
          name:"Wargear 2",
          entryGroupId:"champion::wargear-2",
          constraints:minMax,
          options:[
            {
              name:"Manreaper",
              entryId:"champion::manreaper-single",
              entryGroupId:"champion::wargear-2",
              parentOptionId:"champion::single-parent",
              linkConstraints:minMax
            },
            {
              name:"Plaguespurt gauntlet",
              entryId:"champion::gauntlet-single",
              entryGroupId:"champion::wargear-2",
              parentOptionId:"champion::single-parent",
              linkConstraints:minMax
            },
            {
              name:"Manreaper",
              entryId:"champion::manreaper-double",
              entryGroupId:"champion::wargear-2",
              parentOptionId:"champion::double-parent",
              linkConstraints:minMax
            },
            {
              name:"Plaguespurt gauntlet",
              entryId:"champion::gauntlet-double",
              entryGroupId:"champion::wargear-2",
              parentOptionId:"champion::double-parent",
              linkConstraints:[
                { field:"selections", scope:"parent", type:"min", value:2 },
                { field:"selections", scope:"parent", type:"max", value:2 }
              ]
            }
          ]
        }
      ]
    },
    {
      name:"Deathshroud Terminator",
      entryId:"unit::terminator",
      entryGroupId:"unit::models",
      entryGroupConstraints:[
        { field:"selections", scope:"parent", type:"min", value:3 },
        { field:"selections", scope:"parent", type:"max", value:6 }
      ],
      directOptions:[],
      selectionGroups:[{
        name:"Wargear 3",
        entryGroupId:"terminator::wargear-3",
        constraints:minMax,
        options:[
          {
            name:"Manreaper",
            entryId:"terminator::manreaper",
            entryGroupId:"terminator::wargear-3",
            parentOptionId:"terminator::loadout",
            linkConstraints:minMax
          },
          {
            name:"Plaguespurt gauntlet",
            entryId:"terminator::gauntlet",
            entryGroupId:"terminator::wargear-3",
            parentOptionId:"terminator::loadout",
            linkConstraints:minMax
          }
        ]
      }]
    }
  ];
  const loadout = resolveAlnModelLoadout(models,{
    name:"Terminators du Linceul",
    models:3,
    modelBreakdown:[
      { name:"Champion du Linceul", count:1 },
      { name:"Terminators du Linceul", count:2 }
    ],
    equipmentItems:[
      { name:"Gantelet Gicle-peste", count:2 },
      { name:"Faucheuse d'Hommes", count:2 }
    ],
    modelEquipment:[{
      modelName:"Champion du Linceul",
      items:[
        { name:"Gantelet Gicle-peste", count:1 },
        { name:"Gantelet Gicle-peste supplémentaire", count:1 },
        { name:"Faucheuse d'Hommes", count:1 },
        { name:"Icône du Désespoir (Aura)", count:1 }
      ]
    }]
  },{
    modelAliases:{
      "Champion du Linceul":"Deathshroud Champion",
      "Terminators du Linceul":"Deathshroud Terminator"
    },
    equipmentAliases:{
      "Gantelet Gicle-peste":"Plaguespurt gauntlet",
      "Gantelet Gicle-peste supplémentaire":"Plaguespurt gauntlet",
      "Faucheuse d'Hommes":"Manreaper",
      "Icône du Désespoir (Aura)":"Icon of Despair (Aura)"
    }
  });

  assert.equal(loadout.ready,true);
  assert.deepEqual(loadout.models.map(record=>[record.model.name,record.number]),[
    ["Deathshroud Champion",1],
    ["Deathshroud Terminator",2]
  ]);
  assert.deepEqual(loadout.models[0].selectedOptionCounts,{
    "champion::manreaper-double":1,
    "champion::gauntlet-double":2,
    "champion::icon":1
  });
  assert.deepEqual(loadout.models[1].selectedOptionCounts,{
    "terminator::manreaper":2,
    "terminator::gauntlet":2
  });
});


test("Blightlord ALN squad totals resolve a unique partition of composite Wargear 3 parents", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const modelGroupConstraints = [
    { field:"selections", scope:"parent", type:"min", value:3 },
    { field:"selections", scope:"parent", type:"max", value:10 }
  ];
  const champion = {
    name:"Blightlord Champion",
    entryId:"unit::champion",
    entryGroupId:"unit::models",
    entryGroupConstraints:modelGroupConstraints,
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:"champion::wargear-1",
        constraints:minMax,
        options:[{
          name:"Bubotic blade",
          entryId:"champion::blade",
          entryGroupId:"champion::wargear-1",
          parentOptionId:"champion::blade-parent",
          linkConstraints:minMax
        }]
      },
      {
        name:"Wargear 2",
        entryGroupId:"champion::wargear-2",
        constraints:minMax,
        options:[{
          name:"Combi-bolter",
          entryId:"champion::combi-bolter",
          entryGroupId:"champion::wargear-2",
          parentOptionId:"champion::combi-parent",
          linkConstraints:minMax
        }]
      }
    ]
  };
  const wargear3 = [
    ["Blight launcher","Bubotic blade","launcher-blade"],
    ["Bubotic blade","Combi-bolter","blade-combi"],
    ["Bubotic blade","Combi-weapon","blade-combi-weapon"],
    ["Bubotic blade","Plague spewer","blade-spewer"],
    ["Bubotic blade","Reaper autocannon","blade-reaper"],
    ["Close combat weapon","Plague spewer","ccw-spewer"],
    ["Flail of corruption",null,"flail"]
  ];
  const standard = {
    name:"Blightlord Terminator",
    entryId:"unit::terminator",
    entryGroupId:"unit::models",
    entryGroupConstraints:modelGroupConstraints,
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 3",
      entryGroupId:"terminator::wargear-3",
      constraints:minMax,
      options:wargear3.flatMap(([first,second,parent]) => {
        const entries = [first,second].filter(Boolean);
        return entries.map((name,index)=>({
          name,
          entryId:"terminator::"+parent+"::"+index,
          entryGroupId:"terminator::wargear-3",
          parentOptionId:"terminator::"+parent,
          linkConstraints:minMax
        }));
      })
    }]
  };
  const loadout = resolveAlnModelLoadout([champion,standard],{
    name:"Terminators Rouillarques",
    models:5,
    modelBreakdown:[
      { name:"Champion Rouillarque", count:1 },
      { name:"Terminators Rouillarques", count:4 }
    ],
    equipmentItems:[
      { name:"Combi-Bolter de la Peste", count:2 },
      { name:"Autocanon Reaper", count:1 },
      { name:"Lance-peste", count:1 },
      { name:"Lame bubonique", count:4 }
    ],
    modelEquipment:[{
      modelName:"Champion Rouillarque",
      items:[
        { name:"Combi-Bolter de la Peste", count:1 },
        { name:"Lame bubonique", count:1 }
      ]
    }]
  },{
    modelAliases:{
      "Champion Rouillarque":"Blightlord Champion",
      "Terminators Rouillarques":"Blightlord Terminator"
    },
    equipmentAliases:{
      "Combi-Bolter de la Peste":"Combi-bolter",
      "Autocanon Reaper":"Reaper autocannon",
      "Lance-peste":"Blight launcher",
      "Lame bubonique":"Bubotic blade"
    }
  });

  assert.equal(loadout.ready,true);
  assert.deepEqual(loadout.models.map(record=>[record.model.name,record.number]),[
    ["Blightlord Champion",1],
    ["Blightlord Terminator",1],
    ["Blightlord Terminator",2],
    ["Blightlord Terminator",1]
  ]);
  assert.deepEqual(loadout.models.slice(1).map(record=>record.selectedOptionCounts),[
    {
      "terminator::launcher-blade::0":1,
      "terminator::launcher-blade::1":1
    },
    {
      "terminator::blade-combi::0":2,
      "terminator::blade-combi::1":2
    },
    {
      "terminator::blade-reaper::0":1,
      "terminator::blade-reaper::1":1
    }
  ]);
});


test("Blightlord Wargear 3 totals that do not fit a complete catalogue partition stay unresolved", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const groupConstraints = [
    { field:"selections", scope:"parent", type:"min", value:3 },
    { field:"selections", scope:"parent", type:"max", value:10 }
  ];
  const champion = {
    name:"Blightlord Champion",
    entryId:"unit::champion",
    entryGroupId:"unit::models",
    entryGroupConstraints:groupConstraints,
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:"champion::wargear-1",
        constraints:minMax,
        options:[{
          name:"Bubotic blade",
          entryId:"champion::blade",
          entryGroupId:"champion::wargear-1",
          parentOptionId:"champion::blade-parent",
          linkConstraints:minMax
        }]
      },
      {
        name:"Wargear 2",
        entryGroupId:"champion::wargear-2",
        constraints:minMax,
        options:[{
          name:"Combi-bolter",
          entryId:"champion::combi-bolter",
          entryGroupId:"champion::wargear-2",
          parentOptionId:"champion::combi-parent",
          linkConstraints:minMax
        }]
      }
    ]
  };
  const parents = [
    ["Bubotic blade","Combi-bolter","blade-combi"],
    ["Bubotic blade","Plague spewer","blade-spewer"],
    ["Close combat weapon","Plague spewer","ccw-spewer"]
  ];
  const standard = {
    name:"Blightlord Terminator",
    entryId:"unit::terminator",
    entryGroupId:"unit::models",
    entryGroupConstraints:groupConstraints,
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 3",
      entryGroupId:"terminator::wargear-3",
      constraints:minMax,
      options:parents.flatMap(([first,second,parent])=>[first,second].map((name,index)=>({
        name,
        entryId:"terminator::"+parent+"::"+index,
        entryGroupId:"terminator::wargear-3",
        parentOptionId:"terminator::"+parent,
        linkConstraints:minMax
      })))
    }]
  };
  const loadout = resolveAlnModelLoadout([champion,standard],{
    name:"Terminators Rouillarques",
    models:3,
    modelBreakdown:[
      { name:"Champion Rouillarque", count:1 },
      { name:"Terminators Rouillarques", count:2 }
    ],
    equipmentItems:[
      { name:"Combi-Bolter de la Peste", count:2 },
      { name:"Gerbe-peste", count:1 },
      { name:"Lame bubonique", count:1 },
      { name:"Arme de corps à corps", count:1 }
    ],
    modelEquipment:[{
      modelName:"Champion Rouillarque",
      items:[
        { name:"Combi-Bolter de la Peste", count:1 },
        { name:"Lame bubonique", count:1 }
      ]
    }]
  },{
    modelAliases:{
      "Champion Rouillarque":"Blightlord Champion",
      "Terminators Rouillarques":"Blightlord Terminator"
    },
    equipmentAliases:{
      "Combi-Bolter de la Peste":"Combi-bolter",
      "Gerbe-peste":"Plague spewer",
      "Lame bubonique":"Bubotic blade",
      "Arme de corps à corps":"Close combat weapon"
    }
  });

  assert.equal(loadout.ready,false);
  assert.ok(loadout.ambiguousEquipment.length > 0);
});


test("Death Guard vehicle loadouts keep Defiler and Plagueburst Crawler wargear groups distinct", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const doubleCount = [
    { field:"selections", scope:"parent", type:"min", value:2 },
    { field:"selections", scope:"parent", type:"max", value:2 }
  ];
  const makeOption = (groupId,parentId,name,entryId,constraints=minMax)=>({
    name,
    entryId,
    entryGroupId:groupId,
    parentOptionId:parentId,
    linkConstraints:constraints
  });
  const defiler = {
    name:"Defiler",
    entryId:"unit::defiler",
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:"defiler::wargear-1",
        constraints:minMax,
        options:[
          makeOption("defiler::wargear-1","defiler::hades-parent","Hades battle cannon","defiler::hades")
        ]
      },
      {
        name:"Wargear 2",
        entryGroupId:"defiler::wargear-2",
        constraints:minMax,
        options:[
          makeOption("defiler::wargear-2","defiler::electro-hades","Electroscourge","defiler::electro-hades::electro"),
          makeOption("defiler::wargear-2","defiler::electro-hades","Hades lascannon","defiler::electro-hades::hades"),
          makeOption("defiler::wargear-2","defiler::electro-baleflamer","Electroscourge","defiler::electro-baleflamer::electro"),
          makeOption("defiler::wargear-2","defiler::electro-baleflamer","Heavy baleflamer","defiler::electro-baleflamer::baleflamer"),
          makeOption("defiler::wargear-2","defiler::electro-missile","Electroscourge","defiler::electro-missile::electro"),
          makeOption("defiler::wargear-2","defiler::electro-missile","Heavy missile launcher","defiler::electro-missile::missile"),
          makeOption("defiler::wargear-2","defiler::hades-baleflamer","Hades lascannon","defiler::hades-baleflamer::hades"),
          makeOption("defiler::wargear-2","defiler::hades-baleflamer","Heavy baleflamer","defiler::hades-baleflamer::baleflamer"),
          makeOption("defiler::wargear-2","defiler::hades-missile","Hades lascannon","defiler::hades-missile::hades"),
          makeOption("defiler::wargear-2","defiler::hades-missile","Heavy missile launcher","defiler::hades-missile::missile"),
          makeOption("defiler::wargear-2","defiler::baleflamer-missile","Heavy baleflamer","defiler::baleflamer-missile::baleflamer"),
          makeOption("defiler::wargear-2","defiler::baleflamer-missile","Heavy missile launcher","defiler::baleflamer-missile::missile")
        ]
      },
      {
        name:"Wargear 3",
        entryGroupId:"defiler::wargear-3",
        constraints:minMax,
        options:[
          makeOption("defiler::wargear-3","defiler::two-excruciator","Excruciator cannon","defiler::two-excruciator::cannon",doubleCount)
        ]
      },
      {
        name:"Wargear 4",
        entryGroupId:"defiler::wargear-4",
        constraints:minMax,
        options:[
          makeOption("defiler::wargear-4","defiler::shearing-claws","Shearing claws","defiler::shearing-claws")
        ]
      }
    ]
  };
  const defilerLoadout = resolveAlnModelLoadout([defiler],{
    name:"Profanateur",
    models:1,
    modelBreakdown:[{ name:"Profanateur", count:1 }],
    equipmentItems:[
      { name:"Canon Excruciateur", count:2 },
      { name:"Conflagrateur lourd", count:1 },
      { name:"Lance-missiles lourd", count:1 },
      { name:"Obusier Hades", count:1 },
      { name:"Pinces cisailleuses", count:1 }
    ],
    modelEquipment:[]
  },{
    modelAliases:{ "Profanateur":"Defiler" },
    equipmentAliases:{
      "Canon Excruciateur":"Excruciator cannon",
      "Conflagrateur lourd":"Heavy baleflamer",
      "Lance-missiles lourd":"Heavy missile launcher",
      "Obusier Hades":"Hades battle cannon",
      "Pinces cisailleuses":"Shearing claws"
    }
  });

  assert.equal(defilerLoadout.ready,true);
  assert.deepEqual(defilerLoadout.models[0].selectedOptionCounts,{
    "defiler::hades":1,
    "defiler::baleflamer-missile::baleflamer":1,
    "defiler::baleflamer-missile::missile":1,
    "defiler::two-excruciator::cannon":2,
    "defiler::shearing-claws":1
  });

  const crawler = {
    name:"Plagueburst Crawler",
    entryId:"unit::crawler",
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:"crawler::wargear-1",
        constraints:minMax,
        options:[
          makeOption("crawler::wargear-1","crawler::tracks-mortar","Armoured tracks","crawler::tracks"),
          makeOption("crawler::wargear-1","crawler::tracks-mortar","Plagueburst mortar","crawler::mortar")
        ]
      },
      {
        name:"Wargear 2",
        entryGroupId:"crawler::wargear-2",
        constraints:minMax,
        options:[
          makeOption("crawler::wargear-2","crawler::double-entropy","Entropy cannon","crawler::double-entropy::cannon",doubleCount),
          makeOption("crawler::wargear-2","crawler::double-spitter","Plaguespitter","crawler::double-spitter::spitter",doubleCount)
        ]
      },
      {
        name:"Wargear 3",
        entryGroupId:"crawler::wargear-3",
        constraints:minMax,
        options:[
          makeOption("crawler::wargear-3","crawler::heavy-slugger","Heavy slugger","crawler::heavy-slugger"),
          makeOption("crawler::wargear-3","crawler::rothail","Rothail volley gun","crawler::rothail")
        ]
      }
    ]
  };
  const crawlerLoadout = resolveAlnModelLoadout([crawler],{
    name:"Chenillé Crachepeste",
    models:1,
    modelBreakdown:[{ name:"Chenillé Crachepeste", count:1 }],
    equipmentItems:[
      { name:"Canon Entropie", count:2 },
      { name:"Mortier Crachepeste", count:1 },
      { name:"Sulfateuse", count:1 },
      { name:"Chenilles blindées", count:1 }
    ],
    modelEquipment:[]
  },{
    modelAliases:{ "Chenillé Crachepeste":"Plagueburst Crawler" },
    equipmentAliases:{
      "Canon Entropie":"Entropy cannon",
      "Mortier Crachepeste":"Plagueburst mortar",
      "Sulfateuse":"Heavy slugger",
      "Chenilles blindées":"Armoured tracks"
    }
  });

  assert.equal(crawlerLoadout.ready,true);
  assert.deepEqual(crawlerLoadout.models[0].selectedOptionCounts,{
    "crawler::double-entropy::cannon":2,
    "crawler::tracks":1,
    "crawler::mortar":1,
    "crawler::heavy-slugger":1
  });
});


test("ALN unit loadout resolver refuses ambiguous squad equipment allocation unless explicitly assigned", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const models = [
    { name:"Plague Champion",entryId:"unit::champion",directOptions:[{name:"Plague knives",entryId:"champion::knives"}],selectionGroups:[] },
    { name:"Plague Marine",entryId:"unit::marine",directOptions:[{name:"Plague knives",entryId:"marine::knives"}],selectionGroups:[] }
  ];
  const unit = {
    name:"Plague Marines",
    models:10,
    modelBreakdown:[{name:"Plague Champion",count:1},{name:"Plague Marine",count:9}],
    equipmentItems:[{name:"Plague knives",count:8}],
    modelEquipment:[]
  };
  const ambiguous = resolveAlnModelLoadout(models,unit);
  assert.equal(ambiguous.ready,false);
  assert.equal(ambiguous.ambiguousEquipment.length,1);
  assert.deepEqual(ambiguous.ambiguousEquipment[0].candidateModelNames,["Plague Champion","Plague Marine"]);

  // Even an exact match to one model type's headcount is not proof of
  // ownership when another model type exposes the same equipment option.
  const exactGroupCountUnit = {
    ...unit,
    equipmentItems:[{name:"Plague knives",count:9}]
  };
  const exactGroupCount = resolveAlnModelLoadout(models,exactGroupCountUnit);
  assert.equal(exactGroupCount.ready,false);
  assert.equal(exactGroupCount.ambiguousEquipment.length,1);
  assert.deepEqual(exactGroupCount.ambiguousEquipment[0].candidateModelNames,["Plague Champion","Plague Marine"]);

  const assigned = resolveAlnModelLoadout(models,unit,{
    unitEquipmentAssignments:{ "Plague knives":"Plague Marine" }
  });
  assert.equal(assigned.ready,true);
  assert.deepEqual(assigned.models[1].selectedOptionCounts,{"marine::knives":8});
  assert.deepEqual(assigned.models[0].selectedOptionCounts,{});

  const exactAssigned = resolveAlnModelLoadout(models,exactGroupCountUnit,{
    unitEquipmentAssignments:{ "Plague knives":"Plague Marine" }
  });
  assert.equal(exactAssigned.ready,true);
  assert.deepEqual(exactAssigned.models[1].selectedOptionCounts,{"marine::knives":9});
  assert.deepEqual(exactAssigned.models[0].selectedOptionCounts,{});

  const caltropsOption = (modelName) => ({
    name:"Cluster caltrops",
    entryId:modelName.toLowerCase().replace(/ /g,"-")+"::caltrops",
    entryGroupId:modelName.toLowerCase().replace(/ /g,"-")+"::wargear",
    parentOptionName:"Cluster caltrops",
    parentOptionId:modelName.toLowerCase().replace(/ /g,"-")+"::caltrops-parent",
    targetEntryId:"shared::cluster-caltrops",
    parentSelectionConstraints:[
      {field:"selections",scope:"parent",type:"max",value:1},
      {field:"selections",scope:"unit",type:"max",value:1,includeChildSelections:true}
    ],
    linkConstraints:[
      {field:"selections",scope:"parent",type:"min",value:1},
      {field:"selections",scope:"parent",type:"max",value:1}
    ]
  });
  const noneOption = (modelName) => ({
    name:"None",
    entryId:modelName.toLowerCase().replace(/ /g,"-")+"::none",
    entryGroupId:modelName.toLowerCase().replace(/ /g,"-")+"::wargear",
    parentOptionName:"None",
    parentOptionId:modelName.toLowerCase().replace(/ /g,"-")+"::none-parent"
  });
  const unitLimitedModels = [
    {
      name:"Arena Champion",
      entryId:"unit::arena-champion",
      directOptions:[],
      selectionGroups:[{
        name:"Wargear 1",
        entryGroupId:"unit::arena-champion::wargear",
        defaultSelectionEntryId:"arena-champion::none-parent",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:1}
        ],
        options:[
          noneOption("Arena Champion"),
          caltropsOption("Arena Champion"),
          {
            name:"Optional unselected upgrade",
            entryId:"arena-champion::optional-upgrade",
            entryGroupId:"arena-champion::wargear",
            parentOptionName:"Optional unselected upgrade",
            parentOptionId:"arena-champion::optional-upgrade-parent",
            parentSelectionConstraints:[{
              field:"selections",
              scope:"unit",
              type:"min",
              value:1
            }]
          }
        ],
        selectionGroups:[]
      }]
    },
    {
      name:"Reaver",
      entryId:"unit::reaver",
      directOptions:[],
      selectionGroups:[{
        name:"Wargear 4",
        entryGroupId:"unit::reaver::wargear",
        defaultSelectionEntryId:"reaver::none-parent",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:1}
        ],
        options:[noneOption("Reaver"),caltropsOption("Reaver")],
        selectionGroups:[]
      }]
    }
  ];
  const oneCaltrop = resolveAlnModelLoadout(unitLimitedModels,{
    name:"Reavers",
    models:2,
    modelBreakdown:[
      {name:"Arena Champion",count:1},
      {name:"Reaver",count:1}
    ],
    equipmentItems:[],
    modelEquipment:[{
      modelName:"Arena Champion",
      items:[{name:"Cluster caltrops",count:1}]
    }]
  });
  assert.equal(oneCaltrop.ready,true,JSON.stringify(oneCaltrop.warnings,null,2));
  assert.equal(
    oneCaltrop.models.reduce((sum,record)=>sum+(record.selectedOptionCounts[
      record.model.name==="Arena Champion" ? "arena-champion::caltrops" : "reaver::caltrops"
    ] || 0),0),
    1,
    JSON.stringify(oneCaltrop,null,2)
  );

  const twoCaltrops = resolveAlnModelLoadout(unitLimitedModels,{
    name:"Reavers",
    models:2,
    modelBreakdown:[
      {name:"Arena Champion",count:1},
      {name:"Reaver",count:1}
    ],
    equipmentItems:[{name:"Cluster caltrops",count:1}],
    modelEquipment:[{
      modelName:"Arena Champion",
      items:[{name:"Cluster caltrops",count:1}]
    }]
  },{
    unitEquipmentAssignments:{
      "Cluster caltrops":"Reaver"
    }
  });
  assert.equal(twoCaltrops.ready,false);
  assert.ok(twoCaltrops.warnings.some(warning =>
    warning.includes("unit equipment constraint max 1") &&
    warning.includes("Cluster caltrops") &&
    warning.includes("2 selections")
  ));

  const unitEntryScopeModel = {
    name:"Unit-limited model",
    entryId:"unit::unit-limited-model",
    targetEntryId:"shared::unit-limited-model",
    constraints:[{
      field:"selections",
      scope:"unit",
      type:"max",
      value:0
    }],
    directOptions:[],
    selectionGroups:[]
  };
  const modelEntryUnitLimit = resolveAlnModelLoadout([unitEntryScopeModel],{
    name:"Unit-limited roster",
    models:1,
    modelBreakdown:[{name:"Unit-limited model",count:1}],
    equipmentItems:[],
    modelEquipment:[]
  });
  assert.equal(modelEntryUnitLimit.ready,false);
  assert.ok(modelEntryUnitLimit.warnings.some(warning =>
    warning.includes("unit equipment constraint max 0") &&
    warning.includes("Unit-limited model") &&
    warning.includes("1 selections")
  ));

  const duplicateModel = {
    name:"Generic Warrior",
    entryId:"unit::generic-warrior",
    profiles:[],
    directOptions:[],
    selectionGroups:[]
  };
  const conflictingStats = resolveAlnModelLoadout([duplicateModel],{
    name:"Warriors",
    models:2,
    modelBreakdown:[
      {name:"Generic Warrior",count:1,stats:{M:"6",T:"4",SV:"3+",W:"2",LD:"6+",OC:"1"}},
      {name:"Generic Warrior",count:1,stats:{M:"6",T:"5",SV:"3+",W:"2",LD:"6+",OC:"1"}}
    ],
    equipmentItems:[],
    modelEquipment:[]
  });
  assert.equal(conflictingStats.ready,false);
  assert.ok(conflictingStats.unresolvedModels.some(item =>
    item.reason.includes("conflicting ALN stat profiles")
  ));
});


test("generic catalogue-driven exporter creates an 11e roster and a ROSZ archive", async () => {
  const { parseCataloguePack } = require("../catalogue-xml");
  const { resolveTopLevelEntry, resolveModelEntries, resolveAlnModelLoadout } = require("../catalogue-resolver");
  const { buildResolvedRosterXml } = require("../catalogue-roster-xml");

  const rootXml = [
    '<catalogue id="dg-root" name="Chaos - Death Guard" revision="12" gameSystemId="sys-352e-adc2-7639-d610" library="false">',
    '<entryLinks>',
    '<entryLink id="plague-link" name="Plague Marines" targetId="plague-unit" type="selectionEntry"/>',
    '<entryLink id="pox-lord-link" name="Lord of Poxes" targetId="pox-lord" type="selectionEntry"/>',
    '</entryLinks></catalogue>'
  ].join("");

  const libraryXml = [
    '<catalogue id="dg-lib" name="Death Guard Library" revision="12" gameSystemId="sys-352e-adc2-7639-d610" library="true">',
    '<selectionEntries>',
    '<selectionEntry id="plague-unit" name="Plague Marines" type="unit">',
    '<categoryLinks><categoryLink id="battleline-link" name="Battleline" targetId="battleline-category" primary="true"/><categoryLink id="dg-faction-link" name="Faction: Death Guard" targetId="death-guard-category"/></categoryLinks>',
    '<selectionEntryGroups><selectionEntryGroup id="models" name="Models"><constraints><constraint id="model-min" field="selections" scope="parent" type="min" value="5"/></constraints><selectionEntries>',
    '<selectionEntry id="plague-marine-model" name="Plague Marine" type="model">',
    '<categoryLinks><categoryLink id="model-infantry-link" name="Infantry" targetId="infantry-category"/></categoryLinks>',

    '<entryLinks><entryLink id="knives-link" name="Plague knives" targetId="plague-knives" type="selectionEntry"/></entryLinks>',
    '</selectionEntry></selectionEntries></selectionEntryGroup></selectionEntryGroups></selectionEntry>',
    '<selectionEntry id="pox-lord" name="Lord of Poxes" type="model">',
    '<profiles><profile id="pox-stats" name="Lord of Poxes" typeId="unit-profile-type" typeName="Unit"><characteristics><characteristic name="M" typeId="move">5"</characteristic><characteristic name="T" typeId="toughness">7</characteristic></characteristics></profile></profiles>',
    '<categoryLinks><categoryLink id="character-link" name="Character" targetId="character-category" primary="true"/></categoryLinks>',
    '</selectionEntry>',
    '</selectionEntries>',
    '<sharedSelectionEntries><selectionEntry id="plague-knives" name="Plague knives" type="upgrade">',
    '<profiles><profile id="knives-profile" name="Plague knives" typeId="melee-type" typeName="Melee Weapons"><characteristics><characteristic name="Range" typeId="range">Melee</characteristic><characteristic name="A" typeId="attacks">3</characteristic><characteristic name="WS" typeId="ws">3+</characteristic><characteristic name="S" typeId="strength">4</characteristic><characteristic name="AP" typeId="ap">0</characteristic><characteristic name="D" typeId="damage">1</characteristic></characteristics></profile>',
    '</selectionEntry></sharedSelectionEntries></catalogue>'
  ].join("");

  const gameSystemXml = [
    '<gameSystem id="sys-352e-adc2-7639-d610" name="Warhammer 40,000 11th Edition" revision="10602">',
    '<costTypes><costType id="points-id" name="pts" hidden="false"/></costTypes>',
    '<profileTypes>',
    '<profileType id="unit-profile-type" name="Unit"><characteristicTypes><characteristicType id="move" name="M"/><characteristicType id="toughness" name="T"/><characteristicType id="save" name="Sv"/><characteristicType id="wounds" name="W"/><characteristicType id="leadership" name="LD"/><characteristicType id="objective" name="OC"/><characteristicType id="invulnerable" name="InSv"/></characteristicTypes></profileType>',
    '<profileType id="melee-type" name="Melee Weapons"><characteristicTypes><characteristicType id="range" name="Range"/><characteristicType id="attacks" name="A"/><characteristicType id="ws" name="WS"/><characteristicType id="strength" name="S"/><characteristicType id="ap" name="AP"/><characteristicType id="damage" name="D"/></characteristicTypes></profileType>',
    '<profileType id="ability-type" name="Abilities"><characteristicTypes><characteristicType id="description-id" name="Description"/></characteristicTypes></profileType>',
    '</profileTypes>',
    '<categoryEntries><categoryEntry id="warlord-category" name="Warlord" hidden="false"><constraints><constraint id="warlord-min" field="selections" scope="roster" type="min" value="1"/><constraint id="warlord-max" field="selections" scope="roster" type="max" value="1"/></constraints></categoryEntry><categoryEntry id="infantry-category" name="Infantry" hidden="false"/></categoryEntries>',
    '<forceEntries><forceEntry id="army-roster" name="Army Roster"/></forceEntries>',
    '</gameSystem>'
  ].join("");

  const pack = parseCataloguePack({rootXml,libraryXmls:[libraryXml],gameSystemXml});

  const plagueEntry = resolveTopLevelEntry(pack.rootCatalogue,pack.catalogues,"Plague Marines");
  const plagueModels = resolveModelEntries(plagueEntry.entryId,plagueEntry.target,pack.catalogues);
  const plagueLoadout = resolveAlnModelLoadout(plagueModels,{
    name:"Marines de la Peste",
    models:5,
    points:95,
    modelBreakdown:[{name:"Plague Marine",count:5,stats:{M:"5",T:"6",SV:"3+",W:"2",LD:"7+",OC:"1",InvSv:"4++"}}],
    equipmentItems:[{name:"Couteaux de la Peste",count:5}],
    modelEquipment:[],
    abilities:["Infused with the Blessings of Nurgle"],
    isWarlord:false
  },{equipmentAliases:{"Couteaux de la Peste":"Plague knives"}});

  const poxEntry = resolveTopLevelEntry(pack.rootCatalogue,pack.catalogues,"Lord of Poxes");
  const poxModels = resolveModelEntries(poxEntry.entryId,poxEntry.target,pack.catalogues);
  const poxLoadout = resolveAlnModelLoadout(poxModels,{
    name:"Lord of Poxes",
    models:1,
    points:80,
    modelBreakdown:[{name:"Lord of Poxes",count:1}],
    equipmentItems:[],
    modelEquipment:[],
    abilities:[],
    isWarlord:true
  });

  assert.equal(plagueLoadout.ready,true);
  assert.equal(plagueModels[0].entryGroupConstraints[0].type,"min");
  assert.equal(plagueModels[0].entryGroupConstraints[0].value,5);
  assert.deepEqual(pack.categoryEntries[0].constraints.map(c=>[c.type,c.value]),[["min",1],["max",1]]);
  assert.equal(poxLoadout.ready,true);
  const rosterXml = buildResolvedRosterXml({
    pack,
    title:"Death Guard ALN regression",
    units:[
      {alnUnit:{name:"Marines de la Peste",abilities:["Infused with the Blessings of Nurgle"]},resolvedEntry:plagueEntry,loadout:plagueLoadout},
      {alnUnit:{name:"Lord of Poxes",abilities:[],isWarlord:true},resolvedEntry:poxEntry,loadout:poxLoadout}
    ]
  });
  assert.match(rosterXml,/gameSystemId="sys-352e-adc2-7639-d610"/);
  assert.match(rosterXml,/gameSystemRevision="10602"/);
  assert.match(rosterXml,/catalogueId="dg-root"/);
  assert.match(rosterXml,/entryId="army-roster"/);
  assert.match(rosterXml,/name="Plague Marine"[^>]*number="5"/);
  assert.match(rosterXml,/name="Infantry" entryId="infantry-category"/);
  assert.match(rosterXml,/<profile[^>]*name="Plague Marine"[^>]*typeName="Unit"/);
  assert.match(rosterXml,/<characteristic name="M" typeId="move">5&quot;<\/characteristic>/);
  assert.match(rosterXml,/<characteristic name="InSv" typeId="invulnerable">4\+<\/characteristic>/);
  assert.match(rosterXml,/name="Plague knives"[^>]*number="5"/);
  assert.match(rosterXml,/name="Plague knives"[^>]*type="upgrade"/);
  assert.match(rosterXml,/name="Lord of Poxes"[^>]*type="model"/);
  assert.match(rosterXml,/name="Warlord" entryId="warlord-category"/);
  assert.doesNotMatch(rosterXml,/<costs>|<cost\b/);
  assert.match(rosterXml,/Description complète non fournie par la page ALN/);
  assert.doesNotMatch(rosterXml,/This prose must not be imported/);

  const { buildResolvedRosterArchive } = require("../catalogue-roster-xml");
  const archive = await buildResolvedRosterArchive({
    pack,
    title:"Death Guard ALN regression",
    units:[
      {alnUnit:{name:"Marines de la Peste",abilities:["Infused with the Blessings of Nurgle"]},resolvedEntry:plagueEntry,loadout:plagueLoadout},
      {alnUnit:{name:"Lord of Poxes",abilities:[],isWarlord:true},resolvedEntry:poxEntry,loadout:poxLoadout}
    ]
  });
  assert.equal(archive.filename,"Death_Guard_ALN_regression.rosz");
  const JSZip = require("jszip");
  const opened = await JSZip.loadAsync(archive.buffer);
  const rosterFile = opened.file("Death_Guard_ALN_regression.ros");
  assert.ok(rosterFile);
  assert.equal(await rosterFile.async("string"),archive.xml);
  assert.match(archive.xml,/name="Plague knives"[^>]*number="5"/);
});


test("catalogue group-level linked weapons preserve nested group names and target profiles", () => {
  const { resolveModelEntries } = require("../catalogue-resolver");
  const { serializeResolvedModel } = require("../death-guard-xml");
  const rootPath = "dg-root-link::plague-unit";
  const unit = {
    selectionEntries:[{
      id:"champion",
      name:"Plague Champion",
      type:"model",
      selectionEntryGroups:[{
        id:"wargear",
        name:"Wargear",
        selectionEntryGroups:[{
          id:"ranged",
          name:"Ranged Weapon",
          entryLinks:[{
            id:"pistol-link",
            name:"Plague pistol",
            targetId:"pistol-target",
            type:"selectionEntry"
          }]
        }]
      }]
    }]
  };
  const library = {
    sharedSelectionEntries:[{
      id:"pistol-target",
      name:"Plague pistol",
      type:"upgrade",
      profiles:[{name:"Plague pistol",typeName:"Ranged Weapons",characteristics:{Range:"12"}}]
    }]
  };
  const models=resolveModelEntries(rootPath,unit,[library]);
  const option=models[0].selectionGroups[0].selectionGroups[0].options[0];
  assert.equal(option.entryId,rootPath+"::champion::wargear::pistol-link::pistol-target");
  assert.equal(option.entryGroupId,rootPath+"::champion::wargear::ranged");
  assert.equal(option.group,"Wargear::Ranged Weapon");
  assert.equal(option.profiles[0].name,"Plague pistol");
  assert.equal(option.type,"upgrade");

  const xml=serializeResolvedModel(models[0],{
    number:1,
    selectedOptionIds:[option.entryId],
    renderProfile:profile=>'<profile name="'+profile.name+'"/>'
  });
  assert.match(xml,/entryGroupId="dg-root-link::plague-unit::champion::wargear::ranged"/);
  assert.match(xml,/group="Wargear::Ranged Weapon"/);
  assert.match(xml,/name="Plague pistol"/);
});


test("ALN loadout resolver blocks model compositions that violate catalogue group limits", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const catalogueModels=[{
    name:"Plague Marine",
    entryId:"unit::model",
    entryGroupId:"unit::models",
    group:"Models",
    entryGroupConstraints:[
      {field:"selections",scope:"parent",type:"min",value:5},
      {field:"selections",scope:"parent",type:"max",value:10}
    ],
    directOptions:[],
    selectionGroups:[]
  }];
  const valid=resolveAlnModelLoadout(catalogueModels,{
    name:"Plague Marines",
    models:5,
    modelBreakdown:[{name:"Plague Marine",count:5}],
    equipmentItems:[],
    modelEquipment:[]
  });
  assert.equal(valid.ready,true);

  const invalid=resolveAlnModelLoadout(catalogueModels,{
    name:"Plague Marines",
    models:11,
    modelBreakdown:[{name:"Plague Marine",count:11}],
    equipmentItems:[],
    modelEquipment:[]
  });
  assert.equal(invalid.ready,false);
  assert.ok(invalid.warnings.some(warning=>warning.includes("max 10")));
});


test("ALN loadout resolver enforces required and exclusive catalogue wargear groups", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model=[{
    name:"Plague Champion",
    entryId:"unit::champion",
    directOptions:[],
    selectionGroups:[{
      id:"ranged",
      entryGroupId:"unit::champion::ranged",
      name:"Ranged Weapon",
      constraints:[{field:"selections",scope:"parent",type:"min",value:1},{field:"selections",scope:"parent",type:"max",value:1}],
      options:[
        {name:"Plague pistol",entryId:"unit::champion::pistol"},
        {name:"Bolt pistol",entryId:"unit::champion::bolt-pistol"}
      ],
      selectionGroups:[]
    }]
  }];
  const base={
    name:"Plague Champion",
    models:1,
    modelBreakdown:[{name:"Plague Champion",count:1}],
    equipmentItems:[],
    modelEquipment:[]
  };
  const missing=resolveAlnModelLoadout(model,base);
  assert.equal(missing.ready,false);
  assert.ok(missing.warnings.some(warning=>warning.includes("min 1")));

  const selected=resolveAlnModelLoadout(model,{
    ...base,
    equipmentItems:[{name:"Plague pistol",count:1}]
  });
  assert.equal(selected.ready,true);
  assert.deepEqual(selected.models[0].selectedOptionIds,["unit::champion::pistol"]);
});


test("catalogue wargear group constraints count repeated copies of one selected option", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model = [{
    name:"Wraithlord",
    entryId:"unit::wraithlord",
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 3",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:2},
          {field:"selections",scope:"parent",type:"max",value:2}
        ],
        options:[{name:"Missile launcher",entryId:"unit::wraithlord::missile-launcher"}],
        selectionGroups:[]
      },
      {
        name:"Wargear 4",
        constraints:[
          {field:"selections",scope:"parent",type:"min",value:2},
          {field:"selections",scope:"parent",type:"max",value:2}
        ],
        options:[{name:"Flamer",entryId:"unit::wraithlord::flamer"}],
        selectionGroups:[]
      }
    ]
  }];
  const base = {
    name:"Wraithlord",
    models:1,
    modelBreakdown:[{name:"Wraithlord",count:1}],
    modelEquipment:[],
    equipmentItems:[]
  };

  const valid = resolveAlnModelLoadout(model,{
    ...base,
    equipmentItems:[
      {name:"Missile launcher",count:2},
      {name:"Flamer",count:2}
    ]
  });
  assert.equal(valid.ready,true,JSON.stringify(valid.warnings,null,2));
  assert.deepEqual(valid.models[0].selectedOptionCounts,{
    "unit::wraithlord::missile-launcher":2,
    "unit::wraithlord::flamer":2
  });
  assert.deepEqual(valid.models[0].selectedOptionConstraintCounts,{
    "unit::wraithlord::missile-launcher":2,
    "unit::wraithlord::flamer":2
  });

  const overSelected = resolveAlnModelLoadout(model,{
    ...base,
    equipmentItems:[
      {name:"Missile launcher",count:3},
      {name:"Flamer",count:2}
    ]
  });
  assert.equal(overSelected.ready,false);
  assert.ok(overSelected.warnings.some(warning =>
    warning.includes("max 2") && warning.includes("Wargear 3") && warning.includes("3 selections")
  ));

  const squadModel = [{
    name:"Guardian Defender",
    entryId:"unit::guardian",
    directOptions:[],
    selectionGroups:[{
      name:"Wargear",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[{name:"Shuriken catapult",entryId:"unit::guardian::catapult"}],
      selectionGroups:[]
    }]
  }];
  const squad = resolveAlnModelLoadout(squadModel,{
    name:"Guardian Defenders",
    models:3,
    modelBreakdown:[{name:"Guardian Defender",count:3}],
    equipmentItems:[{name:"Shuriken catapult",count:3}],
    modelEquipment:[]
  });
  assert.equal(squad.ready,true,JSON.stringify(squad.warnings,null,2));
  assert.equal(squad.models[0].number,3);
  assert.equal(squad.models[0].selectedOptionCounts["unit::guardian::catapult"],3);
  assert.equal(squad.models[0].selectedOptionConstraintCounts["unit::guardian::catapult"],1);

  const individuallyEquippedSquad = resolveAlnModelLoadout(squadModel,{
    name:"Guardian Defenders",
    models:3,
    modelBreakdown:[{name:"Guardian Defender",count:3}],
    equipmentItems:[],
    modelEquipment:[1,2,3].map(() => ({
      modelName:"Guardian Defender",
      equipment:"Shuriken catapult",
      items:[{name:"Shuriken catapult",count:1}]
    }))
  });
  assert.equal(individuallyEquippedSquad.ready,true,JSON.stringify(individuallyEquippedSquad.warnings,null,2));
  assert.equal(individuallyEquippedSquad.models[0].selectedOptionCounts["unit::guardian::catapult"],3);
  assert.equal(individuallyEquippedSquad.models[0].selectedOptionConstraintCounts["unit::guardian::catapult"],1);

  const inconsistentIndividualGear = resolveAlnModelLoadout(squadModel,{
    name:"Guardian Defenders",
    models:3,
    modelBreakdown:[{name:"Guardian Defender",count:3}],
    equipmentItems:[],
    modelEquipment:[
      {modelName:"Guardian Defender",items:[{name:"Shuriken catapult",count:1}]},
      {modelName:"Guardian Defender",items:[{name:"Shuriken catapult",count:2}]},
      {modelName:"Guardian Defender",items:[{name:"Shuriken catapult",count:1}]}
    ]
  });
  assert.equal(inconsistentIndividualGear.ready,false);
  assert.ok(inconsistentIndividualGear.warnings.some(warning =>
    warning.includes("Inconsistent per-model equipment constraint quantities")
  ));

  const compositeModel = [{
    name:"Blightlord Terminator",
    entryId:"unit::blightlord",
    directOptions:[],
    selectionGroups:[{
      name:"Composite Wargear",
      entryGroupId:"unit::blightlord::composite-wargear",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        {
          name:"Plaguespurt gauntlet",
          entryId:"unit::blightlord::composite-wargear::gauntlet",
          entryGroupId:"unit::blightlord::composite-wargear",
          parentOptionId:"unit::blightlord::composite-choice",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:2},
            {field:"selections",scope:"parent",type:"max",value:2}
          ]
        },
        {
          name:"Manreaper",
          entryId:"unit::blightlord::composite-wargear::manreaper",
          entryGroupId:"unit::blightlord::composite-wargear",
          parentOptionId:"unit::blightlord::composite-choice",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }
      ],
      selectionGroups:[]
    }]
  }];
  const composite = resolveAlnModelLoadout(compositeModel,{
    name:"Blightlord Terminator",
    models:1,
    modelBreakdown:[{name:"Blightlord Terminator",count:1}],
    equipmentItems:[
      {name:"Plaguespurt gauntlet",count:2},
      {name:"Manreaper",count:1}
    ],
    modelEquipment:[]
  });
  assert.equal(composite.ready,true,JSON.stringify(composite.warnings,null,2));
  assert.equal(composite.models[0].selectedOptionIds.length,2);

  const implicitCompositeModel = [{
    name:"Composite Gear Model",
    entryId:"unit::implicit-composite",
    directOptions:[],
    selectionGroups:[{
      name:"Composite Wargear",
      entryGroupId:"unit::implicit-composite::wargear",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        {
          name:"Main weapon",
          entryId:"unit::implicit-composite::main",
          entryGroupId:"unit::implicit-composite::wargear",
          parentOptionId:"unit::implicit-composite::bundle",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Required companion",
          entryId:"unit::implicit-composite::companion",
          entryGroupId:"unit::implicit-composite::wargear",
          parentOptionId:"unit::implicit-composite::bundle",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Optional companion",
          entryId:"unit::implicit-composite::optional",
          entryGroupId:"unit::implicit-composite::wargear",
          parentOptionId:"unit::implicit-composite::bundle",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:0},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }
      ],
      selectionGroups:[]
    }]
  }];
  const implicitComposite = resolveAlnModelLoadout(implicitCompositeModel,{
    name:"Composite Gear Model",
    models:1,
    modelBreakdown:[{name:"Composite Gear Model",count:1}],
    equipmentItems:[{name:"Main weapon",count:1}],
    modelEquipment:[]
  });
  assert.equal(implicitComposite.ready,true,JSON.stringify(implicitComposite.warnings,null,2));
  assert.deepEqual(implicitComposite.models[0].selectedOptionIds.sort(),[
    "unit::implicit-composite::companion",
    "unit::implicit-composite::main"
  ]);
  assert.equal(
    implicitComposite.models[0].selectedOptionCounts["unit::implicit-composite::companion"],
    1
  );
  assert.equal(
    implicitComposite.models[0].selectedOptionIds.includes("unit::implicit-composite::optional"),
    false
  );

  const doubledCompositeModel = [{
    name:"Double Composite Gear Model",
    entryId:"unit::double-composite",
    directOptions:[],
    selectionGroups:[{
      name:"Composite Wargear",
      entryGroupId:"unit::double-composite::wargear",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        {
          name:"Double main weapon",
          entryId:"unit::double-composite::main",
          entryGroupId:"unit::double-composite::wargear",
          parentOptionId:"unit::double-composite::bundle",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:2},
            {field:"selections",scope:"parent",type:"max",value:2}
          ]
        },
        {
          name:"Single required companion",
          entryId:"unit::double-composite::companion",
          entryGroupId:"unit::double-composite::wargear",
          parentOptionId:"unit::double-composite::bundle",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }
      ],
      selectionGroups:[]
    }]
  }];
  const doubledComposite = resolveAlnModelLoadout(doubledCompositeModel,{
    name:"Double Composite Gear Model",
    models:1,
    modelBreakdown:[{name:"Double Composite Gear Model",count:1}],
    equipmentItems:[{name:"Double main weapon",count:2}],
    modelEquipment:[]
  });
  assert.equal(doubledComposite.ready,true,JSON.stringify(doubledComposite.warnings,null,2));
  assert.deepEqual(doubledComposite.models[0].selectedOptionCounts,{
    "unit::double-composite::main":2,
    "unit::double-composite::companion":1
  });
  assert.deepEqual(doubledComposite.models[0].selectedOptionConstraintCounts,{
    "unit::double-composite::main":2,
    "unit::double-composite::companion":1
  });

  const mismatchedCompositeModel = [{
    name:"Composite Gear Model",
    entryId:"unit::composite-mismatch",
    directOptions:[],
    selectionGroups:[{
      name:"Composite Wargear",
      entryGroupId:"unit::composite-mismatch::wargear",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:2},
        {field:"selections",scope:"parent",type:"max",value:2}
      ],
      options:[
        {
          name:"Composite weapon A",
          entryId:"unit::composite-mismatch::weapon-a",
          entryGroupId:"unit::composite-mismatch::wargear",
          parentOptionId:"unit::composite-mismatch::bundle"
        },
        {
          name:"Composite weapon B",
          entryId:"unit::composite-mismatch::weapon-b",
          entryGroupId:"unit::composite-mismatch::wargear",
          parentOptionId:"unit::composite-mismatch::bundle"
        }
      ],
      selectionGroups:[]
    }]
  }];
  const mismatchedComposite = resolveAlnModelLoadout(mismatchedCompositeModel,{
    name:"Composite Gear Model",
    models:1,
    modelBreakdown:[{name:"Composite Gear Model",count:1}],
    equipmentItems:[
      {name:"Composite weapon A",count:2},
      {name:"Composite weapon B",count:1}
    ],
    modelEquipment:[]
  });
  assert.equal(mismatchedComposite.ready,false);
  assert.ok(mismatchedComposite.warnings.some(warning =>
    warning.includes("inconsistent across linked items") &&
    warning.includes("parent choice count cannot be verified")
  ));

  const modelGroupConstraints = [
    {field:"selections",scope:"parent",type:"min",value:3},
    {field:"selections",scope:"parent",type:"max",value:10}
  ];
  const champion = {
    name:"Blightlord Champion",
    entryId:"unit::blightlord-champion",
    entryGroupId:"unit::models",
    entryGroupConstraints:modelGroupConstraints,
    directOptions:[],
    selectionGroups:[]
  };
  const mixedStandard = {
    name:"Blightlord Terminator",
    entryId:"unit::blightlord-standard",
    entryGroupId:"unit::models",
    entryGroupConstraints:modelGroupConstraints,
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 3",
      entryGroupId:"unit::blightlord-standard::wargear-3",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        {
          name:"Plaguespurt gauntlet",
          entryId:"unit::blightlord-standard::double-gauntlet",
          entryGroupId:"unit::blightlord-standard::wargear-3",
          parentOptionId:"double-gauntlet-manreaper",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:2},
            {field:"selections",scope:"parent",type:"max",value:2}
          ]
        },
        {
          name:"Manreaper",
          entryId:"unit::blightlord-standard::double-gauntlet-manreaper",
          entryGroupId:"unit::blightlord-standard::wargear-3",
          parentOptionId:"double-gauntlet-manreaper",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Combi-bolter",
          entryId:"unit::blightlord-standard::combi",
          entryGroupId:"unit::blightlord-standard::wargear-3",
          parentOptionId:"combi-manreaper",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        },
        {
          name:"Manreaper",
          entryId:"unit::blightlord-standard::combi-manreaper",
          entryGroupId:"unit::blightlord-standard::wargear-3",
          parentOptionId:"combi-manreaper",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }
      ],
      selectionGroups:[]
    }]
  };
  const mixedComposite = resolveAlnModelLoadout([champion,mixedStandard],{
    name:"Blightlord squad",
    models:4,
    modelBreakdown:[
      {name:"Blightlord Champion",count:1},
      {name:"Blightlord Terminator",count:3}
    ],
    equipmentItems:[
      {name:"Plaguespurt gauntlet",count:2},
      {name:"Manreaper",count:3},
      {name:"Combi-bolter",count:2}
    ],
    modelEquipment:[]
  },{
    unitEquipmentAssignments:{
      "Plaguespurt gauntlet":"Blightlord Terminator",
      "Manreaper":"Blightlord Terminator",
      "Combi-bolter":"Blightlord Terminator"
    }
  });
  assert.equal(mixedComposite.ready,true,JSON.stringify(mixedComposite.warnings,null,2));
  assert.deepEqual(mixedComposite.models.map(record=>[record.model.name,record.number]),[
    ["Blightlord Champion",1],
    ["Blightlord Terminator",1],
    ["Blightlord Terminator",2]
  ]);
  assert.deepEqual(mixedComposite.models.slice(1).map(record=>record.selectedOptionCounts),[
    {
      "unit::blightlord-standard::double-gauntlet":2,
      "unit::blightlord-standard::double-gauntlet-manreaper":1
    },
    {
      "unit::blightlord-standard::combi":2,
      "unit::blightlord-standard::combi-manreaper":2
    }
  ]);

  const defaultModel = [{
    name:"Wraithlord",
    entryId:"unit::wraithlord-default",
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 3",
      defaultSelectionEntryId:"none-choice",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:2},
        {field:"selections",scope:"parent",type:"max",value:2}
      ],
      options:[{
        name:"None",
        entryId:"unit::wraithlord-default::none",
        parentOptionId:"none-choice",
        linkConstraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:1}
        ]
      }],
      selectionGroups:[]
    }]
  }];
  const defaultLoadout = resolveAlnModelLoadout(defaultModel,{
    name:"Wraithlord",
    models:1,
    modelBreakdown:[{name:"Wraithlord",count:1}],
    equipmentItems:[],
    modelEquipment:[]
  });
  assert.equal(defaultLoadout.ready,true,JSON.stringify(defaultLoadout.warnings,null,2));
  assert.equal(defaultLoadout.models[0].selectedOptionCounts["unit::wraithlord-default::none"],2);

  const partialDefaultModel = [{
    name:"Kabalite Warrior",
    entryId:"unit::kabalite",
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 1",
      defaultSelectionEntryId:"splinter-rifle",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[
        {
          name:"Dark lance",
          entryId:"unit::kabalite::dark-lance",
          parentOptionId:"dark-lance"
        },
        {
          name:"Splinter rifle",
          entryId:"unit::kabalite::splinter-rifle",
          parentOptionId:"splinter-rifle",
          linkConstraints:[
            {field:"selections",scope:"parent",type:"min",value:1},
            {field:"selections",scope:"parent",type:"max",value:1}
          ]
        }
      ],
      selectionGroups:[]
    }]
  }];
  const partialDefault = resolveAlnModelLoadout(partialDefaultModel,{
    name:"Kabalite Warriors",
    models:2,
    modelBreakdown:[{name:"Kabalite Warrior",count:2}],
    equipmentItems:[{name:"Dark lance",count:1}],
    modelEquipment:[]
  });
  assert.equal(partialDefault.ready,true,JSON.stringify(partialDefault.warnings,null,2));
  assert.deepEqual(partialDefault.models.map(record=>[record.number,record.selectedOptionIds]),[
    [1,["unit::kabalite::dark-lance"]],
    [1,["unit::kabalite::splinter-rifle"]]
  ]);
  assert.deepEqual(partialDefault.models.map(record=>record.selectedOptionCounts),[
    {"unit::kabalite::dark-lance":1},
    {"unit::kabalite::splinter-rifle":1}
  ]);

  const partialWithoutDefaultModel = [{
    name:"Kabalite Warrior",
    entryId:"unit::kabalite-no-default",
    directOptions:[],
    selectionGroups:[{
      name:"Wargear 1",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[{
        name:"Dark lance",
        entryId:"unit::kabalite-no-default::dark-lance",
        parentOptionId:"dark-lance"
      }],
      selectionGroups:[]
    }]
  }];
  const partialWithoutDefault = resolveAlnModelLoadout(partialWithoutDefaultModel,{
    name:"Kabalite Warriors",
    models:2,
    modelBreakdown:[{name:"Kabalite Warrior",count:2}],
    equipmentItems:[{name:"Dark lance",count:1}],
    modelEquipment:[]
  });
  assert.equal(partialWithoutDefault.ready,false);
  assert.ok(partialWithoutDefault.warnings.some(warning =>
    warning.includes("do not account for all 2 models") &&
    warning.includes("no default option")
  ));

  const variableLinkModel = [{
    name:"Flexible Gear Model",
    entryId:"unit::flexible-gear",
    directOptions:[],
    selectionGroups:[{
      name:"Wargear",
      defaultSelectionEntryId:"flexible-choice",
      constraints:[
        {field:"selections",scope:"parent",type:"min",value:1},
        {field:"selections",scope:"parent",type:"max",value:1}
      ],
      options:[{
        name:"Flexible option",
        entryId:"unit::flexible-gear::flexible-option",
        parentOptionId:"flexible-choice",
        number:1,
        linkConstraints:[
          {field:"selections",scope:"parent",type:"min",value:1},
          {field:"selections",scope:"parent",type:"max",value:2}
        ]
      }],
      selectionGroups:[]
    }]
  }];
  const variableSelected = resolveAlnModelLoadout(variableLinkModel,{
    name:"Flexible Gear Model",
    models:1,
    modelBreakdown:[{name:"Flexible Gear Model",count:1}],
    equipmentItems:[{name:"Flexible option",count:2}],
    modelEquipment:[]
  });
  assert.equal(variableSelected.ready,false);
  assert.ok(variableSelected.warnings.some(warning =>
    warning.includes("equipment constraint quantity") &&
    warning.includes("cannot be distributed")
  ));

  const variableDefault = resolveAlnModelLoadout(variableLinkModel,{
    name:"Flexible Gear Model",
    models:1,
    modelBreakdown:[{name:"Flexible Gear Model",count:1}],
    equipmentItems:[],
    modelEquipment:[]
  });
  assert.equal(variableDefault.ready,false);
  assert.ok(variableDefault.warnings.some(warning =>
    warning.includes("default Flexible option") &&
    warning.includes("cannot be inferred safely")
  ));
});


test("ALN div.nom and nested escouade headings parse the real Death Guard markup", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><head><title>Death Guard : Test v11</title></head><body>
      <table><tr><td>
        <div class="nom">[Seigneur de Guerre]<span class="escouade">Seigneur de la Virulence </span></div>
        <div class="cout">130</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>7</td><td>2+/4++</td><td>6</td><td>6+</td><td>1</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Gerbe-peste jumelé</td><td>12</td><td>D6</td><td>N/A</td><td>5</td><td>-1</td><td>1</td><td>Anti-Infanterie 2+, Ignore Le Couvert, Torrent, Jumelé</td></tr>
            <tr class="line"><td class="libelle">Gantelet de la Peste lourd</td><td>Mêlée</td><td>5</td><td>2+</td><td>8</td><td>-2</td><td>2</td><td>Touches Fatales</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Gerbe-peste jumelé, Gantelet de la Peste lourd<br/>
          <i>Aptitudes</i> : Aura Virulente, Bombardement Bactériologique<br/>
          <i>Mots-clés</i> : Chaos, Infanterie, Nurgle, Personnage<br/>
          <i>Mots-clés de faction</i> : Death Guard<br/>
          <i>Optimisations</i> : [Marteau de Mortarion] Vrilles-Effluves
        </div>
      </td></tr></table>
      <table><tr><td>
        <div class="nom"><span class="escouade">Marines de la Peste (10)</span></div>
        <div class="cout">190</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>6</td><td>3+</td><td>2</td><td>6+</td><td>2</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Fuseur</td><td>12</td><td>1</td><td>3+</td><td>9</td><td>-4</td><td>D6</td><td>Fusion 2</td></tr>
            <tr class="line"><td class="libelle">Couteau de la Peste</td><td>Mêlée</td><td>3</td><td>3+</td><td>4</td><td>0</td><td>1</td><td>Touches Fatales</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Fuseur, Couteau de la Peste (9)<br/>
          <i>Aptitudes</i> : Imprégné des Bienfaits de Nurgle<br/>
          <i>Mots-clés</i> : Chaos, Infanterie, Ligne, Marines de la Peste<br/>
          <i>Mots-clés de faction</i> : Death Guard
        </div>
        <div class="figs"><span class="libelle">Champion de la Peste</span><i>Equipement</i> : Fusil à plasma, Couteaux de la Peste, Gantelet énergétique</div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length,2);
  assert.equal(parsed.units[0].name,"Seigneur de la Virulence");
  assert.equal(parsed.units[0].isWarlord,true);
  assert.equal(parsed.units[0].stats.InvSv,"4++");
  assert.equal(parsed.units[0].weapons[0].BSWS,"N/A");
  assert.deepEqual(parsed.units[0].enhancements,["[Marteau de Mortarion] Vrilles-Effluves"]);
  assert.equal(parsed.units[1].name,"Marines de la Peste");
  assert.equal(parsed.units[1].models,10);
  assert.equal(parsed.units[1].modelEquipment.length,1);
  assert.equal(parsed.units[1].modelEquipment[0].modelName,"Champion de la Peste");
  assert.deepEqual(parsed.units[1].modelBreakdown.map(model=>[model.name,model.count]),[
    ["Champion de la Peste",1],
    ["Marines de la Peste",9]
  ]);
  assert.deepEqual(parsed.units[1].equipmentItems,[
    {name:"Fuseur",count:1},
    {name:"Couteau de la Peste",count:9}
  ]);
  assert.deepEqual(parsed.units[1].modelEquipment[0].items,[
    {name:"Fusil à plasma",count:1},
    {name:"Couteaux de la Peste",count:1},
    {name:"Gantelet énergétique",count:1}
  ]);
});


test("Miasmic Malignifier 1+1 ALN terrain parts resolve as one catalogue model", () => {
  const { extractAlnListJson } = require("../converter");
  const html = [
    "<html><body>",
    "<table><tr><td>",
    '<div class="nom">Miasmic Malignifier (1 + 1)</div>',
    '<div class="cout">105</div>',
    '<div class="profils">',
    '<div class="cont-profil type-profil-1"><table class="profil">',
    "<tr class=\"head\"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>",
    "<tr class=\"line\"><td>-</td><td>10</td><td>3+</td><td>12</td><td>6+</td><td>0</td><td></td></tr>",
    "</table></div>",
    '<div class="cont-profil type-profil-4"><table class="profil">',
    "<tr class=\"head\"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>",
    "<tr class=\"line\"><td>Puanteur toxique</td><td>9</td><td>2D6</td><td>N/A</td><td>3</td><td>0</td><td>1</td><td>Ignore Couvert, Torrent</td></tr>",
    "</table></div>",
    "</div>",
    '<div class="options">',
    "<i>Equipement</i> : Noxious stink<br/>",
    "<i>Aptitudes</i> : Putrecent Fog (Aura), Ceramite Cover, Fortification, Nurgle's Gift (Aura), Deadly Demise D3<br/>",
    "<i>Mots-clés</i> : Chaos, Frame, Miasmic Malignifier, Fortification, Smoke, Nurgle<br/>",
    "<i>Mots-clés de faction</i> : Death Guard + Pox Furnace",
    "</div>",
    "</td></tr></table>",
    "</body></html>"
  ].join("");
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,1);
  const unit = parsed.units[0];
  assert.equal(unit.name,"Miasmic Malignifier");
  assert.equal(unit.models,1);
  assert.deepEqual(unit.modelCounts,[1]);
  assert.deepEqual(unit.listedModelCounts,[1,1]);
  assert.equal(unit.listedPhysicalParts,2);
  assert.deepEqual(unit.modelBreakdown.map(model=>[model.name,model.count]),[
    ["Miasmic Malignifier",1]
  ]);
  assert.deepEqual(unit.modelComponents,[{
    name:"Pox Furnace",
    count:1,
    kind:"terrain_component",
    attachedTo:"Miasmic Malignifier",
    countsAsModel:false,
    description:"Composant de décor physiquement distinct associé au Miasmic Malignifier. En 11e édition, les deux éléments sont traités comme un seul modèle ; ce composant ne crée donc pas une sélection de modèle indépendante."
  }]);
  assert.deepEqual(unit.factionKeywords,["Death Guard"]);
  assert.equal(unit.weapons[0].name,"Puanteur toxique");
});


test("model-composition aliases split a generic source row into configured catalogue variants", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const models = [
    {
      name:"Plague Champion",
      entryId:"unit::champion",
      directOptions:[
        {name:"Plague pistol",entryId:"champion::pistol"},
        {name:"Plague knives",entryId:"champion::knives"}
      ],
      selectionGroups:[]
    },
    {
      name:"Plague Marine w/ boltgun",
      entryId:"unit::boltgun",
      directOptions:[{name:"Plague knives",entryId:"boltgun::knives"}],
      selectionGroups:[]
    },
    {
      name:"Plague Marine w/ heavy plague weapon",
      entryId:"unit::heavy",
      directOptions:[
        {name:"Plague knives",entryId:"heavy::knives"},
        {name:"Heavy plague weapon",entryId:"heavy::weapon"}
      ],
      selectionGroups:[]
    },
    {
      name:"Plague Marine w/ bubotic weapons",
      entryId:"unit::bubotic",
      directOptions:[
        {name:"Plague knives",entryId:"bubotic::knives"},
        {name:"Bubotic weapons",entryId:"bubotic::weapon"}
      ],
      selectionGroups:[]
    }
  ];
  const alnUnit = {
    name:"Marines de la Peste",
    models:10,
    modelBreakdown:[
      {name:"Champion de la Peste",count:1,stats:{M:"5",T:"6"}},
      {name:"Marines de la Peste",count:9,stats:{M:"5",T:"6"}}
    ],
    equipmentItems:[
      {name:"Couteaux de la Peste",count:9},
      {name:"Arme lourde de la Peste",count:4},
      {name:"Armes buboniques",count:4}
    ],
    modelEquipment:[{
      modelName:"Champion de la Peste",
      items:[
        {name:"Pistolet à plasma",count:1},
        {name:"Couteaux de la Peste",count:1}
      ]
    }]
  };
  const loadout = resolveAlnModelLoadout(models,alnUnit,{
    modelAliases:{
      "Champion de la Peste":"Plague Champion",
      "Marines de la Peste":"Plague Marine w/ boltgun"
    },
    modelCompositionAliases:{
      "Arme lourde de la Peste":{
        sourceModelName:"Marines de la Peste",
        modelName:"Plague Marine w/ heavy plague weapon"
      },
      "Armes buboniques":{
        sourceModelName:"Marines de la Peste",
        modelName:"Plague Marine w/ bubotic weapons"
      }
    },
    equipmentAliases:{
      "Pistolet à plasma":"Plague pistol",
      "Couteaux de la Peste":"Plague knives",
      "Arme lourde de la Peste":"Heavy plague weapon",
      "Armes buboniques":"Bubotic weapons"
    }
  });

  assert.equal(loadout.ready,true);
  assert.deepEqual(loadout.models.map(record=>[record.model.name,record.number]),[
    ["Plague Champion",1],
    ["Plague Marine w/ boltgun",1],
    ["Plague Marine w/ heavy plague weapon",4],
    ["Plague Marine w/ bubotic weapons",4]
  ]);
  assert.deepEqual(loadout.models[0].selectedOptionCounts,{
    "champion::pistol":1,
    "champion::knives":1
  });
  assert.deepEqual(loadout.models[1].selectedOptionCounts,{ "boltgun::knives":1 });
  assert.deepEqual(loadout.models[2].selectedOptionCounts,{
    "heavy::knives":4,
    "heavy::weapon":4
  });
  assert.deepEqual(loadout.models[3].selectedOptionCounts,{
    "bubotic::knives":4,
    "bubotic::weapon":4
  });
});

test("Death Guard ALN composition aliases reject over-allocation of a generic squad row", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const models=[
    {name:"Plague Marine",entryId:"unit::marine",directOptions:[],selectionGroups:[]},
    {name:"Plague Marine w/ heavy plague weapon",entryId:"unit::heavy",directOptions:[],selectionGroups:[]}
  ];
  const loadout=resolveAlnModelLoadout(models,{
    name:"Plague Marines",
    models:5,
    modelBreakdown:[{name:"Marines de la Peste",count:5}],
    equipmentItems:[{name:"Arme lourde de la Peste",count:6}],
    modelEquipment:[]
  },{
    modelAliases:{"Marines de la Peste":"Plague Marine"},
    modelCompositionAliases:{
      "Arme lourde de la Peste":{
        sourceModelName:"Marines de la Peste",
        modelName:"Plague Marine w/ heavy plague weapon"
      }
    }
  });
  assert.equal(loadout.ready,false);
  assert.ok(loadout.unresolvedModels.some(item=>item.reason.includes("exceeds the remaining ALN source-row count")));
});


test("French ALN melee weapon resolves to an English catalogue option by exact weapon profile", () => {
  const { matchModelEquipmentOptions } = require("../catalogue-resolver");
  const model={
    name:"Plague Marine",
    entryId:"unit::marine",
    directOptions:[{
      name:"Plague knives",
      entryId:"unit::marine::knives",
      profiles:[{
        name:"Plague knives",
        typeName:"Melee Weapons",
        characteristics:{Range:"Melee",A:"3",WS:"3+",S:"4",AP:"0",D:"1"}
      }]
    }],
    selectionGroups:[]
  };
  const result=matchModelEquipmentOptions(model,[{
    name:"Couteau de la Peste",
    count:9
  }],{},{
    "couteau de la peste":{
      name:"Couteau de la Peste",
      Range:"Mêlée",
      A:"3",
      BSWS:"3+",
      S:"4",
      AP:"0",
      D:"1",
      weaponType:"melee"
    }
  });
  assert.equal(result.unmatched.length,0);
  assert.equal(result.ambiguous.length,0);
  assert.deepEqual(result.selectedOptionIds,["unit::marine::knives"]);
  assert.deepEqual(result.selectedOptionCounts,{"unit::marine::knives":9});
});

test("an empty catalogue weapon profile permits an exact named ALN equipment alias without profile-only guessing", () => {
  const { matchModelEquipmentOptions } = require("../catalogue-resolver");
  const emptyProfile = {
    name:"Encarmine Weapon",
    typeName:"Melee Weapons",
    characteristics:{Range:"",A:"",WS:"",S:"",AP:"",D:""}
  };
  const model = {
    name:"Sanguinary Guard",
    entryId:"sanguinary-guard",
    directOptions:[{
      name:"Encarmine Weapon",
      entryId:"encarmine-weapon",
      profiles:[emptyProfile]
    }],
    selectionGroups:[]
  };
  const sourceWeapon = {
    name:"Arme Carmin",
    Range:"Mêlée",
    A:"4",
    BSWS:"2+",
    S:"6",
    AP:"-2",
    D:"2",
    weaponType:"melee"
  };

  const exactAlias = matchModelEquipmentOptions(
    model,
    [{name:"Arme Carmin",count:1}],
    {"Arme Carmin":"Encarmine Weapon"},
    {"arme carmin":sourceWeapon}
  );
  assert.deepEqual(exactAlias.selectedOptionIds,["encarmine-weapon"]);
  assert.deepEqual(exactAlias.unmatched,[]);
  assert.deepEqual(exactAlias.ambiguous,[]);

  const profileOnly = matchModelEquipmentOptions(
    model,
    [{name:"Arme inconnue",count:1}],
    {},
    {"arme inconnue":sourceWeapon}
  );
  assert.deepEqual(profileOnly.selectedOptionIds,[]);
  assert.deepEqual(profileOnly.ambiguous,[]);
  assert.deepEqual(profileOnly.unmatched,["Arme inconnue"]);

  const contradictoryModel = {
    ...model,
    directOptions:[{
      name:"Encarmine Weapon",
      entryId:"encarmine-weapon",
      profiles:[{
        name:"Encarmine Weapon",
        typeName:"Melee Weapons",
        characteristics:{Range:"Mêlée",A:"4",WS:"2+",S:"5",AP:"-2",D:"2"}
      }]
    }]
  };
  const contradictory = matchModelEquipmentOptions(
    contradictoryModel,
    [{name:"Arme Carmin",count:1}],
    {"Arme Carmin":"Encarmine Weapon"},
    {"arme carmin":sourceWeapon}
  );
  assert.deepEqual(contradictory.selectedOptionIds,[]);
  assert.deepEqual(contradictory.unmatched,["Arme Carmin"]);
});


test("ALN weapon profile matching refuses catalogue options with identical weapon statistics", () => {
  const { matchModelEquipmentOptions } = require("../catalogue-resolver");
  const profile={
    typeName:"Ranged Weapons",
    characteristics:{Range:"12",A:"1",BS:"3+",S:"4",AP:"0",D:"1"}
  };
  const model={
    name:"Plague Marine",
    entryId:"unit::marine",
    directOptions:[
      {name:"Weapon A",entryId:"weapon-a",profiles:[profile]},
      {name:"Weapon B",entryId:"weapon-b",profiles:[profile]}
    ],
    selectionGroups:[]
  };
  const result=matchModelEquipmentOptions(model,[{name:"Pistolet inconnu",count:1}],{},{
    "pistolet inconnu":{
      name:"Pistolet inconnu",
      Range:"12",
      A:"1",
      BSWS:"3+",
      S:"4",
      AP:"0",
      D:"1"
    }
  });
  assert.deepEqual(result.selectedOptionIds,[]);
  assert.deepEqual(result.ambiguous,[{
    sourceName:"Pistolet inconnu",
    candidateEntryIds:["weapon-a","weapon-b"]
  }]);
});


test("ALN equipment profile aliases bridge different singular/plural French labels to catalogue wargear", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const model=[{
    name:"Plague Marine",
    entryId:"unit::marine",
    directOptions:[{
      name:"Plague knives",
      entryId:"unit::marine::knives",
      profiles:[{
        name:"Plague knives",
        typeName:"Melee Weapons",
        characteristics:{Range:"Melee",A:"3",WS:"3+",S:"4",AP:"0",D:"1"}
      }]
    }],
    selectionGroups:[]
  }];
  const loadout=resolveAlnModelLoadout(model,{
    name:"Plague Marines",
    models:9,
    modelBreakdown:[{name:"Plague Marine",count:9}],
    equipmentItems:[{name:"Couteaux de la Peste",count:9}],
    modelEquipment:[],
    weapons:[{
      name:"Couteau de la Peste",
      Range:"Mêlée",
      A:"3",
      BSWS:"3+",
      S:"4",
      AP:"0",
      D:"1",
      weaponType:"melee"
    }]
  },{
    equipmentProfileAliases:{
      "Couteaux de la Peste":"Couteau de la Peste"
    }
  });
  assert.equal(loadout.ready,true);
  assert.deepEqual(loadout.models[0].selectedOptionCounts,{"unit::marine::knives":9});
});


test("Deathshroud ALN card separates the Champion and preserves the double-gauntlet loadout", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Terminators du Linceul (3)</span></div>
        <div class="cout">160</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>7</td><td>2+/4++</td><td>4</td><td>6+</td><td>1</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Gantelet Gicle-peste</td><td>12</td><td>D6</td><td>N/A</td><td>3</td><td>0</td><td>1</td><td>Anti-Infanterie 4+, Torrent</td></tr>
            <tr class="line"><td class="libelle">Faucheuse d'Hommes - Frappe</td><td>Mêlée</td><td>4</td><td>2+</td><td>8</td><td>-2</td><td>2</td><td>Touches Fatales</td></tr>
            <tr class="line"><td class="libelle">Faucheuse d'Hommes - Balayage</td><td>Mêlée</td><td>8</td><td>3+</td><td>4</td><td>-1</td><td>1</td><td>Touches Fatales</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Gantelet Gicle-peste (2), Faucheuse d'Hommes (2)<br/>
          <i>Aptitudes</i> : Garde Silencieuse, La Mort Approche, Bienfait de Nurgle (Aura), Frappe en Profondeur<br/>
          <i>Mots-clés</i> : Chaos, Infanterie, Nurgle, Terminator, Terminators du Linceul<br/>
          <i>Mots-clés de faction</i> : Death Guard
          <div class="figs">
            <span class="libelle">Champion du Linceul</span>
            <i>Equipement</i> : Gantelet Gicle-peste, Gantelet Gicle-peste supplémentaire, Faucheuse d'Hommes, Icône du Désespoir (Aura)
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,1);
  const unit = parsed.units[0];
  assert.equal(unit.name,"Terminators du Linceul");
  assert.equal(unit.models,3);
  assert.deepEqual(unit.modelBreakdown.map(model=>[model.name,model.count]),[
    ["Champion du Linceul",1],
    ["Terminators du Linceul",2]
  ]);
  assert.deepEqual(unit.equipmentItems,[
    {name:"Gantelet Gicle-peste",count:2},
    {name:"Faucheuse d'Hommes",count:2}
  ]);
  assert.deepEqual(unit.modelEquipment[0],{
    modelName:"Champion du Linceul",
    equipment:"Gantelet Gicle-peste, Gantelet Gicle-peste supplémentaire, Faucheuse d'Hommes, Icône du Désespoir (Aura)",
    items:[
      {name:"Gantelet Gicle-peste",count:1},
      {name:"Gantelet Gicle-peste supplémentaire",count:1},
      {name:"Faucheuse d'Hommes",count:1},
      {name:"Icône du Désespoir (Aura)",count:1}
    ]
  });
});

test("ALN parser splits multiple named model equipment blocks inside one figs container", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Exo-armures Broadside (3)</span></div>
        <div class="cout">255</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>5</td><td>2+</td><td>4</td><td>7+</td><td>2</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Fusil-rail lourd</td><td>60</td><td>2</td><td>4+</td><td>12</td><td>-4</td><td>D6+1</td><td>Lourd</td></tr>
            <tr class="line"><td class="libelle">Fusil à plasma froid jumelé</td><td>18</td><td>1</td><td>4+</td><td>8</td><td>-3</td><td>3</td><td>Jumelé</td></tr>
            <tr class="line"><td class="libelle">Missile Seeker</td><td>48</td><td>1</td><td>4+</td><td>14</td><td>-3</td><td>D6+1</td><td>Usage unique</td></tr>
            <tr class="line"><td class="libelle">Masse écrasante</td><td>Mêlée</td><td>3</td><td>5+</td><td>6</td><td>0</td><td>1</td><td></td></tr>
            <tr class="line"><td class="libelle">Drone Lance-Missiles</td><td>30</td><td>2</td><td>5+</td><td>7</td><td>-1</td><td>2</td><td></td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Fusil-rail lourd (3), Fusil à plasma froid jumelé (3), Missile Seeker (3), Masse écrasante (3), Drone Lance-Missiles (3)
          <br/><i>Aptitudes</i> : Blindage Avancé
          <br/><i>Mots-clés de faction</i> : T'au Empire
          <div class="figs">
            <span class="libelle">1ère Shas'ui Broadside</span>
            <i>Equipement</i> : Fusil-rail lourd, Fusil à plasma froid jumelé, Missile Seeker, Masse écrasante, Drone Lance-Missiles (2)
            <span class="libelle">Shas'vre Broadside</span>
            <i>Equipement</i> : Fusil-rail lourd, Fusil à plasma froid jumelé, Missile Seeker, Masse écrasante, Drone Lance-Missiles
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length, 1);
  const unit = parsed.units[0];
  assert.equal(unit.name, "Exo-armures Broadside");
  assert.equal(unit.models, 3);
  assert.deepEqual(unit.modelEquipment.map(item => item.modelName), [
    "1ère Shas'ui Broadside",
    "Shas'vre Broadside"
  ]);
  assert.deepEqual(unit.modelEquipment.map(item => item.items), [
    [
      {name:"Fusil-rail lourd",count:1},
      {name:"Fusil à plasma froid jumelé",count:1},
      {name:"Missile Seeker",count:1},
      {name:"Masse écrasante",count:1},
      {name:"Drone Lance-Missiles",count:2}
    ],
    [
      {name:"Fusil-rail lourd",count:1},
      {name:"Fusil à plasma froid jumelé",count:1},
      {name:"Missile Seeker",count:1},
      {name:"Masse écrasante",count:1},
      {name:"Drone Lance-Missiles",count:1}
    ]
  ]);
  assert.deepEqual(unit.modelBreakdown.map(model => [model.name,model.count]), [
    ["1ère Shas'ui Broadside",1],
    ["Shas'vre Broadside",1],
    ["Exo-armures Broadside",1]
  ]);
});


test("ALN parser refuses to merge multiple unlabelled model equipment blocks", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Escouade test (2)</span></div>
        <div class="cout">100</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr><td>6</td><td>4</td><td>3+</td><td>2</td><td>7+</td><td>1</td><td></td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Arme A, Arme B
          <div class="figs">Modèle A Equipement : Arme A Modèle B Equipement : Arme B</div>
          <i>Mots-clés de faction</i> : T'au Empire
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,1);
  assert.equal(parsed.units[0].modelEquipment.length,1);
  assert.equal(parsed.units[0].modelEquipment[0].modelName,"");
  assert.deepEqual(parsed.units[0].modelEquipment[0].items,[]);
});

test("real-shaped Aeldari platform card preserves the 10+1 model split and platform-owned equipment", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Gardiens de Choc (10 + 1)</span></div>
        <div class="cout">100</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>7</td><td>3</td><td>4+</td><td>1</td><td>7+</td><td>2</td><td class="libelle">Gardiens de Choc</td></tr>
            <tr class="line"><td>7</td><td>3</td><td>4+</td><td>2</td><td>7+</td><td>0</td><td class="libelle">Plateforme écailles de serpent</td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Pistolet shuriken</td><td>12</td><td>1</td><td>3+</td><td>4</td><td>-1</td><td>1</td><td>Assaut, Pistolet</td></tr>
            <tr class="line"><td class="libelle">Bouclier Serpent</td><td>12</td><td>1</td><td>3+</td><td>8</td><td>-2</td><td>2</td><td></td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Pistolet shuriken (6), Fusil à fusion de Gardien (2), Lance-flammes (2), Arme de mélée de Gardien (8), Épée énergétique (2)
          <br/><i>Aptitudes</i> : Lames de Choc, Plateforme Asservie, Transe Guerrière
          <br/><i>Mots-clés</i> : Aeldari, Explosifs, Gardiens, Gardiens de Choc, Infanterie, Ligne
          <br/><i>Mots-clés de faction</i> : Asuryani
          <div class="figs">
            <span class="libelle">+ Plateforme écailles de serpent</span>
            <i>Equipement</i> : Bouclier Serpent
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length,1);
  const unit = parsed.units[0];
  assert.equal(unit.name,"Gardiens de Choc");
  assert.deepEqual(unit.modelCounts,[10,1]);
  assert.deepEqual(unit.modelBreakdown.map(model=>[model.name,model.count]),[
    ["Gardiens de Choc",10],
    ["Plateforme écailles de serpent",1]
  ]);
  assert.deepEqual(unit.modelEquipment,[{
    modelName:"Plateforme écailles de serpent",
    equipment:"Bouclier Serpent",
    items:[{name:"Bouclier Serpent",count:1}]
  }]);
});


test("real-shaped T'au Broadside card splits named Shas'ui and Shas'vre equipment from the remaining model", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Exo-armures Broadside (3)</span></div>
        <div class="cout">255</div>
        <div class="profils">
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Fusil-rail lourd</td><td>60</td><td>2</td><td>4+</td><td>12</td><td>-4</td><td>D6+1</td><td>Lourd</td></tr>
            <tr class="line"><td class="libelle">Fusil à plasma froid jumelé</td><td>18</td><td>1</td><td>4+</td><td>8</td><td>-3</td><td>3</td><td>Jumelé</td></tr>
            <tr class="line"><td class="libelle">Missile Seeker</td><td>48</td><td>1</td><td>4+</td><td>14</td><td>-3</td><td>D6+1</td><td>Usage unique</td></tr>
            <tr class="line"><td class="libelle">Masse écrasante</td><td>Mêlée</td><td>3</td><td>5+</td><td>6</td><td>0</td><td>1</td><td></td></tr>
            <tr class="line"><td class="libelle">Drone Lance-Missiles</td><td>30</td><td>2</td><td>5+</td><td>7</td><td>-1</td><td>2</td><td></td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Aptitudes</i> : Blindage Avancé, Pour le Bien Suprême
          <br/><i>Mots-clés</i> : Broadside, Exo-Armure, Marcheur, Véhicule
          <br/><i>Mots-clés de faction</i> : T'au Empire
          <div class="figs">
            <span class="libelle">1ère Shas'ui Broadside</span>
            <i>Equipement</i> : Fusil-rail lourd, Fusil à plasma froid jumelé, Missile Seeker, Masse écrasante, Drone Lance-Missiles (2)
            <span class="libelle">Shas'vre Broadside</span>
            <i>Equipement</i> : Fusil-rail lourd, Fusil à plasma froid jumelé, Missile Seeker, Masse écrasante, Drone Lance-Missiles
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length,1);
  const unit = parsed.units[0];
  assert.equal(unit.name,"Exo-armures Broadside");
  assert.equal(unit.models,3);
  assert.deepEqual(unit.modelBreakdown.map(model=>[model.name,model.count]),[
    ["1ère Shas'ui Broadside",1],
    ["Shas'vre Broadside",1],
    ["Exo-armures Broadside",1]
  ]);
  assert.deepEqual(unit.modelEquipment.map(item=>item.modelName),[
    "1ère Shas'ui Broadside",
    "Shas'vre Broadside"
  ]);
  assert.equal(unit.modelEquipment[0].items.find(item=>item.name==="Drone Lance-Missiles").count,2);
  assert.equal(unit.modelEquipment[1].items.find(item=>item.name==="Drone Lance-Missiles").count,1);
});

test("ALN parser counts repeated same-name model instances in mixed Votann squads", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Maître-Fer Brôkhyr (5)</span></div>
        <div class="cout">75</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>5</td><td>4+</td><td>4</td><td>7+</td><td>1</td><td class="libelle">Maître-Fer Brôkhyr</td></tr>
            <tr class="line"><td>5</td><td>5</td><td>4+</td><td>2</td><td>7+</td><td>1</td><td class="libelle">Assistant Cognat de Fer</td></tr>
            <tr class="line"><td>5</td><td>5</td><td>4+</td><td>1</td><td>7+</td><td>1</td><td class="libelle">E-COG</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Tromblon à gravitons, Marteau à gravitons
          <br/><i>Aptitudes</i> : Expert du Corroyage, Soutien de la Guilde Brôkhyr
          <br/><i>Mots-clés de faction</i> : Ligues de Votann
          <div class="figs">
            <span class="libelle">Assistant Cognat de Fer</span>
            <i>Equipement</i> : Découpeuse à faisceau laser, Arme de corps à corps
            <span class="libelle">E-COG</span>
            <i>Equipement</i> : Bras manipulateurs
            <span class="libelle">E-COG</span>
            <i>Equipement</i> : Chalumeau à plasma
            <span class="libelle">E-COG</span>
            <i>Equipement</i> : Pistolet bolter modèle Autoch, Arme de corps à corps
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length,1);
  const unit = parsed.units[0];
  assert.equal(unit.models,5);
  assert.equal(unit.modelCompositionKnown,true);
  assert.deepEqual(unit.modelBreakdown.map(model=>[model.name,model.count]),[
    ["Maître-Fer Brôkhyr",1],
    ["Assistant Cognat de Fer",1],
    ["E-COG",3]
  ]);
  assert.deepEqual(unit.modelBreakdown.map(model=>model.stats.W),["4","2","1"]);
  assert.deepEqual(unit.modelEquipment.map(item=>item.modelName),[
    "Assistant Cognat de Fer","E-COG","E-COG","E-COG"
  ]);
  assert.deepEqual(unit.modelEquipment.map(item=>item.items.map(equipment=>equipment.name)),[
    ["Découpeuse à faisceau laser","Arme de corps à corps"],
    ["Bras manipulateurs"],
    ["Chalumeau à plasma"],
    ["Pistolet bolter modèle Autoch","Arme de corps à corps"]
  ]);
});


test("ALN parser marks mixed model composition unknown when multiple profile types lack count evidence", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Escouade mixte (5)</span></div>
        <div class="cout">100</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>5</td><td>4+</td><td>4</td><td>7+</td><td>1</td><td class="libelle">Modèle A</td></tr>
            <tr class="line"><td>5</td><td>5</td><td>4+</td><td>2</td><td>7+</td><td>1</td><td class="libelle">Modèle B</td></tr>
            <tr class="line"><td>5</td><td>5</td><td>4+</td><td>1</td><td>7+</td><td>1</td><td class="libelle">Modèle C</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Arme A, Arme B
          <br/><i>Mots-clés de faction</i> : Faction test
          <div class="figs">
            <span class="libelle">Modèle B</span>
            <i>Equipement</i> : Arme B
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,1);
  assert.equal(parsed.units[0].modelCompositionKnown,false);
  assert.deepEqual(parsed.units[0].modelBreakdown,[]);
});


test("current-shaped Aeldari cards preserve the named Corsair Felarch and attached Yriel leader", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <div class="card">
        <p class="nom">Corsaires Néantari (10)</p><p class="cout">110</p>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>7</td><td>3</td><td>4+</td><td>1</td><td>7+</td><td>2</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Disloqueur</td><td>18</td><td>1</td><td>3+</td><td>8</td><td>-4</td><td>D6+1</td><td>Assaut</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Pistolet shuriken (7), Disloqueur, Lacérateur
          <br/><i>Aptitudes</i> : Écumeurs de l'Espace, Transe Guerrière
          <br/><i>Mots-clés</i> : Aeldari, Anhrathe, Corsaires Néantari, Infanterie
          <br/><i>Mots-clés de faction</i> : Asuryani
          <div class="figs">
            <span class="libelle">Felarque Néantari</span>
            <i>Equipement</i> : Neuro-disrupteur, Arme de corps à corps, Épée énergétique, Bouclier de brume
          </div>
        </div>
      </div>
      <div class="card">
        <p class="nom">Meneur : Prince Yriel</p><p class="cout">105</p>
        <div class="options">
          <i>Equipement</i> : Œil de la Colère, Pistolet shuriken, Lance du Crépuscule
          <br/><i>Aptitudes</i> : Commandant Stratégique, Héros Pirate, Meneur
          <br/><i>Mots-clés</i> : Aeldari, Anhrathe, Héros Épique, Infanterie, Personnage
          <br/><i>Mots-clés de faction</i> : Asuryani
        </div>
      </div>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length,2);
  assert.equal(parsed.points,215);
  assert.equal(parsed.units[0].modelCompositionKnown,true);
  assert.deepEqual(parsed.units[0].modelBreakdown.map(model=>[model.name,model.count]),[
    ["Felarque Néantari",1],
    ["Corsaires Néantari",9]
  ]);
  assert.deepEqual(parsed.units[0].modelEquipment[0].items.map(item=>item.name),[
    "Neuro-disrupteur","Arme de corps à corps","Épée énergétique","Bouclier de brume"
  ]);
  assert.equal(parsed.units[1].name,"Prince Yriel");
  assert.equal(parsed.units[1].sourceName,"Meneur : Prince Yriel");
  assert.equal(parsed.units[1].isLeader,true);
  assert.equal(parsed.units[1].roleLabel,"Meneur");
});

test("current-shaped T'au Broadside cards normalize typographic apostrophes in named model equipment", () => {
  const { extractAlnListJson } = require("../converter");
  const html = `
    <html><body>
      <div class="card">
        <div class="nom"><span class="escouade">Exo-armures Broadside (3)</span></div>
        <div class="cout">255</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>5</td><td>2+</td><td>8</td><td>7+</td><td>2</td><td class="libelle"></td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Aptitudes</i> : Blindage Avancé, Pour le Bien Suprême
          <br/><i>Mots-clés</i> : Broadside, Exo-Armure, Marcheur, Véhicule
          <br/><i>Mots-clés de faction</i> : T'au Empire
          <div class="figs">
            <span class="libelle"> 1ère Shas’ui Broadside</span>
            <i>Equipement</i> : Fusil-rail lourd, Fusil à plasma froid jumelé, Missile Seeker
            <span class="libelle"> Shas’vre Broadside</span>
            <i>Equipement</i> : Fusil-rail lourd, Fusil à plasma froid jumelé, Missile Seeker, Masse écrasante
          </div>
        </div>
      </div>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.equal(parsed.units.length,1);
  assert.equal(parsed.units[0].modelCompositionKnown,true);
  assert.deepEqual(parsed.units[0].modelBreakdown.map(model=>[model.name,model.count]),[
    ["1ère Shas’ui Broadside",1],
    ["Shas’vre Broadside",1],
    ["Exo-armures Broadside",1]
  ]);
  assert.equal(parsed.units[0].modelEquipment[0].modelName,"1ère Shas’ui Broadside");
  assert.equal(parsed.units[0].modelEquipment[1].modelName,"Shas’vre Broadside");
  assert.deepEqual(parsed.units[0].modelEquipment[1].items.map(item=>item.name),[
    "Fusil-rail lourd","Fusil à plasma froid jumelé","Missile Seeker","Masse écrasante"
  ]);
});


test("ALN structural parser recognizes legacy faction labels and stops before attached equipment", () => {
  const html = `
    <html><body>
      <div class="card">
        <div class="nom">Corsaires Neantari (10)</div>
        <div class="cout">110</div>
        <div class="options">
          <i>Equipement</i> : Pistolet shuriken (7), Disloqueur<br/>
          <i>Aptitudes</i> : Ecumeurs de l'Espace<br/>
          <i>Mots-clés</i> : Aeldari, Infanterie, Ligne<br/>
          <i>Etiquettes</i> : Asuryani Felarque Neantari
          <i>Equipement</i> : Neuro-disrupteur, Bouclier de brume
        </div>
      </div>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,1);
  assert.equal(parsed.faction, "Non spécifiée");
  assert.deepEqual(parsed.units[0].factionKeywords,["Asuryani Felarque Neantari"]);
  assert.deepEqual(parsed.units[0].equipmentItems,[
    {name:"Pistolet shuriken",count:7},
    {name:"Disloqueur",count:1}
  ]);
});


test("structural ALN parser keeps mixed faction keywords per unit and leaves roster faction neutral", () => {
  const html = `
    <html><body>
      <h1>Mixed ALN roster</h1>
      <table><tr><td>
        <p class="nom">Plague Marines (5)</p><p class="cout">100</p>
        <div class="options">
          Equipement : Bolter (4), Plague knife (5)<br/>
          Mots-clés : Infanterie, Ligne<br/>
          Mots-clés de faction : Death Guard
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Kabalite Warriors (10)</p><p class="cout">110</p>
        <div class="options">
          Equipement : Splinter rifle (10)<br/>
          Mots-clés : Infanterie, Ligne<br/>
          Mots-clés de faction : Drukhari
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Unknown Fortification</p><p class="cout">80</p>
        <div class="options">
          Equipement : Defence array
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.faction,"Non spécifiée");
  assert.equal(parsed.units.length,3);
  assert.deepEqual(parsed.units.map(unit=>unit.factionKeywords),[
    ["Death Guard"],
    ["Drukhari"],
    []
  ]);
  assert.equal(
    parsed.warnings.some(warning=>/Aucun mot-clé de faction/.test(warning)),
    false
  );
});


test("ALN card labels remain separate when faction keywords and enhancements change order", () => {
  const html = `
    <html><body>
      <table><tr><td>
        <p class="nom">Plague Marines (5)</p>
        <p class="cout">100</p>
        <div class="options">
          Optimisations : The Droning<br/>
          Mots clés de faction : Death Guard<br/>
          Mots clés : Infanterie, Ligne<br/>
          Aptitudes : Disgustingly Resilient<br/>
          Equipement : Boltgun (5), Plague knife (5)
        </div>
      </td></tr></table>
      <table><tr><td>
        <p class="nom">Intercessors (5)</p>
        <p class="cout">90</p>
        <div class="options">
          Equipment : Bolt rifle (5)<br/>
          Abilities : Oath of Moment<br/>
          Keywords : Infantry, Battleline<br/>
          Faction keywords : Adeptus Astartes, Ultramarines<br/>
          Enhancements : Adept of the Codex
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,2);

  const plague = parsed.units[0];
  assert.deepEqual(plague.equipmentItems,[
    {name:"Boltgun",count:5},
    {name:"Plague knife",count:5}
  ]);
  assert.deepEqual(plague.abilities,["Disgustingly Resilient"]);
  assert.deepEqual(plague.keywords,["Infanterie","Ligne"]);
  assert.deepEqual(plague.factionKeywords,["Death Guard"]);
  assert.deepEqual(plague.enhancements,["The Droning"]);

  const marines = parsed.units[1];
  assert.deepEqual(marines.equipmentItems,[{name:"Bolt rifle",count:5}]);
  assert.deepEqual(marines.abilities,["Oath of Moment"]);
  assert.deepEqual(marines.keywords,["Infantry","Battleline"]);
  assert.deepEqual(marines.factionKeywords,["Adeptus Astartes","Ultramarines"]);
  assert.deepEqual(marines.enhancements,["Adept of the Codex"]);
});


test("counted composite wargear ignores same-named options in unrelated catalogue groups", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const groupId = "sword-brethren::wargear";
  const option = (name,id,parentOptionId) => ({
    name,
    entryId:id,
    entryGroupId:groupId,
    parentOptionId,
    parentOptionName:parentOptionId,
    linkConstraints:minMax
  });
  const model = [{
    name:"Sword Brother",
    entryId:"sword-brethren::model",
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:groupId,
        constraints:minMax,
        options:[
          option("Heavy bolt pistol","bundle-a::pistol","bundle-a"),
          option("Master-crafted power weapon","bundle-a::weapon","bundle-a"),
          option("Hand flamer","bundle-b::flamer","bundle-b"),
          option("Master-crafted power weapon","bundle-b::weapon","bundle-b"),
          option("Plasma pistol","bundle-c::pistol","bundle-c"),
          option("Thunder hammer","bundle-c::hammer","bundle-c")
        ]
      },
      {
        name:"Unrelated unit wargear",
        entryGroupId:"unrelated::wargear",
        constraints:[],
        options:[{
          name:"Heavy bolt pistol",
          entryId:"unrelated::pistol",
          entryGroupId:"unrelated::wargear",
          parentOptionId:"unrelated::parent",
          parentOptionName:"Unrelated bolt pistol",
          linkConstraints:minMax
        }]
      }
    ]
  }];
  const resolution = resolveAlnModelLoadout(model,{
    name:"Sword Brethren Squad",
    models:5,
    modelBreakdown:[{name:"Sword Brother",count:5}],
    equipmentItems:[
      {name:"Heavy bolt pistol",count:2},
      {name:"Hand flamer",count:2},
      {name:"Plasma pistol",count:1},
      {name:"Master-crafted power weapon",count:4},
      {name:"Thunder hammer",count:1}
    ],
    modelEquipment:[]
  });

  assert.equal(resolution.ready,true,JSON.stringify(resolution.warnings,null,2));
  const variants = resolution.models.map(record => ({
    count:record.number,
    optionIds:Object.keys(record.selectedOptionCounts).sort()
  })).sort((left,right) => left.count - right.count ||
    left.optionIds.join("|").localeCompare(right.optionIds.join("|"))
  );
  assert.deepEqual(variants,[
    {
      count:1,
      optionIds:["bundle-c::hammer","bundle-c::pistol"]
    },
    {
      count:2,
      optionIds:["bundle-a::pistol","bundle-a::weapon"]
    },
    {
      count:2,
      optionIds:["bundle-b::flamer","bundle-b::weapon"]
    }
  ]);
  assert.equal(resolution.models.reduce((sum,record)=>sum+record.number,0),5);
  assert.deepEqual(resolution.unmatchedEquipment,[]);
  assert.deepEqual(resolution.ambiguousEquipment,[]);
});


test("single-model composite matching selects one unique bundle among duplicate child names", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const option = (name,id,parentOptionId) => ({
    name,
    entryId:id,
    entryGroupId:"wargear-two",
    parentOptionId,
    parentOptionName:parentOptionId,
    linkConstraints:minMax
  });
  const model = [{
    name:"Intercessor Sergeant",
    entryId:"intercessor-sergeant",
    directOptions:[],
    selectionGroups:[
      {
        name:"Wargear 1",
        entryGroupId:"wargear-one",
        constraints:minMax,
        options:[{
          name:"Bolt Pistol",
          entryId:"bolt-pistol",
          entryGroupId:"wargear-one",
          parentOptionId:"bolt-pistol-parent",
          parentOptionName:"Bolt Pistol",
          linkConstraints:minMax
        }]
      },
      {
        name:"Wargear 2",
        entryGroupId:"wargear-two",
        constraints:minMax,
        options:[
          option("Bolt Rifle","bolt-rifle-chainsword","bundle-bolt-rifle-chainsword"),
          option("Chainsword","chainsword-child","bundle-bolt-rifle-chainsword"),
          option("Bolt Rifle","bolt-rifle-knives","bundle-bolt-rifle-knives"),
          option("Knives and Fists","knives-child","bundle-bolt-rifle-knives"),
          option("Bolt Rifle","bolt-rifle-power-fist","bundle-bolt-rifle-power-fist"),
          option("Power Fist","power-fist-child","bundle-bolt-rifle-power-fist"),
          option("Bolt Rifle","bolt-rifle-power-weapon","bundle-bolt-rifle-power-weapon"),
          option("Power Weapon","power-weapon-child","bundle-bolt-rifle-power-weapon"),
          option("Bolt Rifle","bolt-rifle-hammer","bundle-bolt-rifle-hammer"),
          option("Thunder Hammer","hammer-child","bundle-bolt-rifle-hammer")
        ]
      }
    ]
  }];
  const resolution = resolveAlnModelLoadout(model,{
    name:"Intercessor Squad",
    models:1,
    modelBreakdown:[{name:"Intercessor Sergeant",count:1}],
    equipmentItems:[],
    modelEquipment:[{
      modelName:"Intercessor Sergeant",
      items:[
        {name:"Bolt rifle",count:1},
        {name:"Bolt pistol",count:1},
        {name:"Knives and fists",count:1}
      ]
    }]
  });

  assert.equal(resolution.ready,true,JSON.stringify(resolution,null,2));
  assert.deepEqual(resolution.unmatchedEquipment,[]);
  assert.deepEqual(resolution.ambiguousEquipment,[]);
  assert.deepEqual(
    resolution.models[0].selectedOptionIds.sort(),
    ["bolt-pistol","bolt-rifle-knives","knives-child"].sort()
  );
});
test("Miasmic Malignifier component rule does not collapse unrelated 1+1 units", () => {
  const { extractAlnListJson } = require("../converter");
  const source = [
    "<html><body><table><tr><td>",
    '<div class="nom">Other Fortification (1 + 1)</div>',
    '<div class="cout">100</div>',
    '<div class="cont-profil type-profil-1"><table class="profil">',
    "<tr><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>",
    "<tr><td>-</td><td>10</td><td>3+</td><td>12</td><td>6+</td><td>0</td><td></td></tr>",
    "</table></div>",
    '<div class="options">',
    "<i>Equipement</i> : Other equipment<br/>",
    "<i>Mots-clés de faction</i> : Death Guard + Pox Furnace",
    "</div></td></tr></table></body></html>"
  ].join("");
  const parsed = extractAlnListJson(source);
  assert.equal(parsed.units.length, 1);
  assert.equal(parsed.units[0].models, 2);
  assert.deepEqual(parsed.units[0].modelCounts, [1, 1]);
  assert.equal((parsed.units[0].modelComponents || []).length, 0);
  assert.deepEqual(parsed.units[0].factionKeywords, ["Death Guard + Pox Furnace"]);
});


test("adjacent inline ALN faction labels remain visible in one combined keyword value", () => {
  const html = `
    <html><body>
      <table><tr><td>
        <p class="nom">Generic Astartes Unit</p>
        <p class="cout">100</p>
        <div class="options">
          <i>Mots-clés de faction</i> :
          <span>Adeptus Astartes</span><span>Dark Angels</span><span>Blood Angels</span>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);

  assert.equal(parsed.units.length, 1);
  assert.deepEqual(parsed.units[0].factionKeywords, [
    "Adeptus Astartes Dark Angels Blood Angels"
  ]);
});


test("ALN cards remain parseable when unit points are absent", () => {
  const html = '<html><body><table><tr><td>' +
    '<p class="nom">Guardian Defenders (10 + 1)</p>' +
    '<div class="profils"><div class="cont-profil type-profil-1"><table class="profil">' +
    '<tr><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>' +
    '<tr><td>7</td><td>3</td><td>4+</td><td>1</td><td>7+</td><td>2</td><td>Guardian Defender</td></tr>' +
    '</table></div></div>' +
    '<div class="options"><p>Equipement : Catapulte shuriken</p><p>Mots-clés de faction : Asuryani</p></div>' +
    '</td></tr></table></body></html>';
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length, 1);
  assert.equal(parsed.units[0].name, "Guardian Defenders");
  assert.equal(parsed.units[0].models, 11);
  assert.equal(parsed.units[0].points, null);
  assert.equal(parsed.points, null);
});
