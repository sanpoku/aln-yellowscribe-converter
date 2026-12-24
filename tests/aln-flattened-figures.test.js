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
  assert.equal(unit.modelCompositionKnown,true);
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
