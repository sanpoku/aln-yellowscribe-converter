const test = require("node:test");
const assert = require("node:assert/strict");
const { extractAlnListJson } = require("../converter");

test("flattened Death Guard model loadouts keep four Plague Marines separate from their Champion", () => {
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Marines de la Peste (5)</span></div>
        <div class="cout">110</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>6</td><td>3+</td><td>2</td><td>7+</td><td>1</td><td class="libelle">Champion de la Peste</td></tr>
            <tr class="line"><td>5</td><td>6</td><td>3+</td><td>2</td><td>7+</td><td>1</td><td class="libelle">Plague Marine</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Fusil bolter de la Peste (4), Couteaux de la Peste (4), Pistolet à plasma
          <br/><i>Mots-clés</i> : Chaos, Infanterie, Nurgle, Marines de la Peste
          <br/><i>Mots-clés de faction</i> : Death Guard
          <div class="figs">Champion de la Peste Equipement : Pistolet à plasma, Arme de corps à corps Plague Marine (4) Equipement : Fusil bolter de la Peste, Couteaux de la Peste Aptitudes : Infanterie, Meneur</div>
        </div>
      </td></tr></table>
    </body></html>`;

  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length, 1);

  const unit = parsed.units[0];
  assert.equal(unit.name, "Marines de la Peste");
  assert.equal(unit.models, 5);
  assert.deepEqual(
    unit.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Champion de la Peste", 1],
      ["Plague Marine", 4]
    ]
  );
  assert.deepEqual(
    unit.modelEquipment.map(model => [model.modelName, model.modelCount]),
    [
      ["Champion de la Peste", 1],
      ["Plague Marine", 4]
    ]
  );
  assert.deepEqual(
    unit.modelEquipment.map(model => model.items.map(item => item.name)),
    [
      ["Pistolet à plasma", "Arme de corps à corps"],
      ["Fusil bolter de la Peste", "Couteaux de la Peste"]
    ]
  );
  assert.ok(unit.modelEquipment.every(model =>
    !/Aptitudes|Mots-clés|Death Guard/.test(model.equipment)
  ));
});


// Source shape: https://40k.armylistnetwork.com/liste-1881095-850.html
// The page describes one Champion in .figs and aggregates equipment for the
// four remaining Plague Marines at squad level.
test("five-model Death Guard ALN card keeps its named Champion and four standard Marines distinct", () => {
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Marines de la Peste (5)</span></div>
        <div class="cout">95</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>6</td><td>3+</td><td>2</td><td>6+</td><td>2</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Bolter de la Peste</td><td>24</td><td>2</td><td>3+</td><td>4</td><td>0</td><td>1</td><td>Touches Fatales</td></tr>
            <tr class="line"><td class="libelle">Lance-peste</td><td>24</td><td>D3</td><td>3+</td><td>6</td><td>-1</td><td>2</td><td>Touches Fatales, Déflagration</td></tr>
            <tr class="line"><td class="libelle">Couteau de la Peste</td><td>Mêlée</td><td>3</td><td>3+</td><td>4</td><td>0</td><td>1</td><td>Touches Fatales</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Bolter de la Peste (3), Lance-peste, Couteau de la Peste (4)
          <br/><i>Aptitudes</i> : Imprégné des Bienfaits de Nurgle, Bienfait de Nurgle (Aura)
          <br/><i>Mots-clés</i> : Chaos, Grenades, Infanterie, Ligne, Marines de la Peste, Nurgle
          <br/><i>Mots-clés de faction</i> : Death Guard
          <div class="figs">
            <span class="libelle">Champion de la Peste</span>
            <i>Equipement</i> : Fusil à plasma, Gantelet énergétique
          </div>
        </div>
      </td></tr></table>
    </body></html>`;

  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length, 1);

  const unit = parsed.units[0];
  assert.equal(unit.name, "Marines de la Peste");
  assert.equal(unit.models, 5);
  assert.deepEqual(
    unit.modelBreakdown.map(model => [model.name, model.count]),
    [
      ["Champion de la Peste", 1],
      ["Marines de la Peste", 4]
    ]
  );
  assert.deepEqual(unit.equipmentItems, [
    {name:"Bolter de la Peste",count:3},
    {name:"Lance-peste",count:1},
    {name:"Couteau de la Peste",count:4}
  ]);
  assert.deepEqual(unit.modelEquipment, [{
    modelName:"Champion de la Peste",
    equipment:"Fusil à plasma, Gantelet énergétique",
    items:[
      {name:"Fusil à plasma",count:1},
      {name:"Gantelet énergétique",count:1}
    ]
  }]);
});


test("parsed five-model ALN Plague Marine card resolves its Champion and all four standard loadouts", () => {
  const { resolveAlnModelLoadout } = require("../catalogue-resolver");
  const minMax = [
    { field:"selections", scope:"parent", type:"min", value:1 },
    { field:"selections", scope:"parent", type:"max", value:1 }
  ];
  const modelLimit = [
    { field:"selections", scope:"parent", type:"min", value:5 },
    { field:"selections", scope:"parent", type:"max", value:10 }
  ];
  const models = [
    {
      name:"Plague Champion",
      entryId:"unit::champion",
      entryGroupId:"unit::models",
      entryGroupConstraints:modelLimit,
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
      entryGroupConstraints:modelLimit,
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
  const html = `
    <html><body>
      <table><tr><td>
        <div class="nom"><span class="escouade">Marines de la Peste (5)</span></div>
        <div class="cout">95</div>
        <div class="profils">
          <div class="cont-profil type-profil-1"><table class="profil">
            <tr class="head"><td>M</td><td>E</td><td>SV</td><td>PV</td><td>CD</td><td>CO</td><td></td></tr>
            <tr class="line"><td>5</td><td>6</td><td>3+</td><td>2</td><td>6+</td><td>2</td><td class="libelle"></td></tr>
          </table></div>
          <div class="cont-profil type-profil-4"><table class="profil">
            <tr class="head"><td></td><td>Portée</td><td>A</td><td>C/T</td><td>F</td><td>PA</td><td>D</td><td>Capacités</td></tr>
            <tr class="line"><td class="libelle">Bolter de la Peste</td><td>24</td><td>2</td><td>3+</td><td>4</td><td>0</td><td>1</td><td>Touches Fatales</td></tr>
            <tr class="line"><td class="libelle">Lance-peste</td><td>24</td><td>D3</td><td>3+</td><td>6</td><td>-1</td><td>2</td><td>Touches Fatales, Déflagration</td></tr>
            <tr class="line"><td class="libelle">Couteau de la Peste</td><td>Mêlée</td><td>3</td><td>3+</td><td>4</td><td>0</td><td>1</td><td>Touches Fatales</td></tr>
          </table></div>
        </div>
        <div class="options">
          <i>Equipement</i> : Bolter de la Peste (3), Lance-peste, Couteau de la Peste (4)
          <br/><i>Aptitudes</i> : Imprégné des Bienfaits de Nurgle
          <br/><i>Mots-clés de faction</i> : Death Guard
          <div class="figs">
            <span class="libelle">Champion de la Peste</span>
            <i>Equipement</i> : Fusil à plasma, Gantelet énergétique
          </div>
        </div>
      </td></tr></table>
    </body></html>`;
  const parsed = extractAlnListJson(html);
  assert.equal(parsed.units.length,1);
  const unit = parsed.units[0];

  const loadout = resolveAlnModelLoadout(models,unit,{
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

  if (!loadout.ready) {
    throw new Error("PLAGUE_RESOLVER_DIAGNOSTIC " + JSON.stringify({
      modelCompositionKnown:unit.modelCompositionKnown,
      modelBreakdown:unit.modelBreakdown,
      equipmentItems:unit.equipmentItems,
      modelEquipment:unit.modelEquipment,
      issues:loadout.issues,
      warnings:loadout.warnings,
      unmatchedEquipment:loadout.unmatchedEquipment,
      ambiguousEquipment:loadout.ambiguousEquipment,
      unresolvedModels:loadout.unresolvedModels,
      models:loadout.models
    }));
  }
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
