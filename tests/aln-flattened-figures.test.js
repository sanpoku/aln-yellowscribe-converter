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
