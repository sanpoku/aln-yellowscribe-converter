const test = require("node:test");
const assert = require("node:assert/strict");
const { getDefaultFactionAliases } = require("../faction-aliases");

test("built-in French ALN aliases are selected by normalized root catalogue name", () => {
  const custodes = getDefaultFactionAliases("Imperium - Adeptus Custodes");
  const aeldari = getDefaultFactionAliases("Xenos - Aeldari");
  const necrons = getDefaultFactionAliases("Xenos - Necrons");
  const deathGuard = getDefaultFactionAliases("Chaos - Death Guard");
  const drukhari = getDefaultFactionAliases("Xenos - Drukhari");
  const orks = getDefaultFactionAliases("Xenos - Orks");

  assert.equal(orks.modelAliases["Boyz"], "Boy");
  assert.equal(orks.modelAliases["Boss Nob"], "Nob");
  assert.equal(orks.modelAliases["Gretchins"], "Gretchin");
  assert.equal(orks.modelAliases["Boyz sur Squigliers"], "Squighog Boy");
  assert.equal(orks.modelAliases["Nob sur Squig Krazeur"], "Nob on Smasha Squig");
  assert.equal(orks.modelAliases["Boss de Guerre"], "Warboss");
  assert.equal(orks.modelAliases["Boit'kitu"], "Killa Kan");
  assert.equal(orks.units["Wazdakka Gutsmek"].equipmentAliases["Chop’-traîne"], "Grabba dragga");
  assert.deepEqual(orks.units["Wazdakka Gutsmek"].equipmentProfileAliases["Chop’-traîne"], [
    "Chop’-traîne - Tir",
    "Chop’-traîne - Mêlée"
  ]);
  assert.equal(orks.units["Motards de guerre"].equipmentAliases["Double Kombi-rokette"], "Dual Kombi-rokkit");
  assert.deepEqual(orks.units["Motards de guerre"].equipmentProfileAliases["Double Kombi-rokette"], [
    "Double Kombi-rokette – Dakkafling’",
    "Double Kombi-rokette – Rokette Kikass"
  ]);
  assert.equal(orks.units["Kanonnière"].equipmentAliases.Kanon, "Kannon");
  assert.deepEqual(orks.units["Kanonnière"].equipmentProfileAliases.Kanon, [
    "Kanon - Frag",
    "Kanon - Obus"
  ]);
  assert.equal(orks.units["Boyz Alpagueurs"].equipmentAliases["Kalibr'"], "Slugga");
  assert.equal(orks.units["Boyz Alpagueurs"].equipmentAliases["Kikoup'"], "Choppa");
  assert.equal(orks.units["Boyz Alpagueurs"].equipmentAliases["Sékateur énergétik'"], "Power Snappa");
  assert.deepEqual(orks.units["Boyz Alpagueurs"].equipmentProfileAliases["Kikoup'"], [
    "Kikoup' - Standard",
    "Kikoup' - Chasseur"
  ]);
  assert.equal(orks.units["Boyz Alpagueurs"].unitEquipmentAssignments["Kalibr'"], "Beast Snagga Boy");
  assert.equal(orks.unitAliases["Trike Morkitu"], "Deffkilla Wartrike");
  assert.equal(orks.modelAliases["Trike Morkitu"], "Deffkilla Wartrike");
  assert.equal(orks.units["Trike Morkitu"].enhancementAliases["[Kulte d'la Vitess'] La Kompèt'"], "Competitive Streak");
  assert.equal(orks.units["Trike Morkitu"].equipmentAliases["Fuzis kiboum"], "Boomstikks");
  assert.equal(orks.units["Trike Morkitu"].equipmentAliases["Jet kitu"], "Killa Jet");
  assert.deepEqual(orks.units["Trike Morkitu"].equipmentProfileAliases["Jet kitu"], [
    "Jet kitu - kram'",
    "Jet kitu - koup'"
  ]);
  assert.equal(orks.units["Trike Morkitu"].equipmentAliases["Pince Kichop'"], "Snagga Klaw");
  assert.equal(orks.unitAliases["Motoch'nill'"], "Wartrakks");
  assert.equal(orks.units["Motoch'nill'"].modelAliases["Motoch'nill'"], "Wartrakk");
  assert.equal(orks.units["Motoch'nill'"].equipmentAliases["Fling' kustom"], "Kustom shoota");
  assert.equal(orks.units["Motoch'nill'"].equipmentAliases["Lanceur Multi-klateur"], "Multi-busta Launcha");
  assert.equal(orks.units["Motoch'nill'"].equipmentAliases["Kikoup' kustom"], "Kustom Choppa");
  assert.equal(orks.unitAliases["Mekadakka de gros mek"], "Big Mek Dakkarig");
  assert.equal(orks.units["Mekadakka de gros mek"].modelAliases["Mekadakka de gros mek"], "Big Mek Dakkarig");
  assert.equal(orks.units["Mekadakka de gros mek"].equipmentAliases["Canon Blitz"], "Blitzkannon");
  assert.equal(orks.units["Mekadakka de gros mek"].equipmentAliases["Lanceur Multi-klateur"], "Multi-busta Launcha");
  assert.equal(orks.units["Mekadakka de gros mek"].equipmentAliases["Pieds kikraz’"], "Stompy Feet");
  assert.equal(orks.unitAliases["Nob Portétendar"], "Bannernob");
  assert.equal(orks.units["Nob Portétendar"].modelAliases["Nob Portétendar"], "Bannernob");
  assert.equal(orks.units["Nob Portétendar"].equipmentAliases["Fling'"], "Shoota");
  assert.equal(orks.unitAliases["Boss Dresseur"], "Beastboss");
  assert.equal(orks.units["Boss Dresseur"].modelAliases["Boss Dresseur"], "Beastboss");
  assert.equal(orks.units["Boss Dresseur"].equipmentAliases["Pince d’Alpagueur et Kikoup’ à Bestiass"], "Beast Snagga Klaw and Beastchoppa");
  assert.equal(orks.unitAliases["Médiboss"], "Painboss");
  assert.equal(orks.units["Médiboss"].modelAliases["Médiboss"], "Painboss");
  assert.equal(orks.units["Médiboss"].equipmentAliases["Pince d'Alpagueur"], "Beast Snagga Klaw");
  assert.equal(orks.units["Médiboss"].reportEquipmentProfileMismatches, true);
  assert.deepEqual(orks.units["Trike Morkitu"].equipmentProfileAliases["Pince Kichop'"], [
    "Pince Kichop' - Mêlée",
    "Pince Kichop' - Tir"
  ]);
  assert.equal(custodes.unitAliases["Custodiens Allarus"], "Allarus Custodians");
  assert.equal(custodes.equipmentAliases["Coque blindée"], "Armoured hull");
  assert.equal(aeldari.unitAliases["Avatar de Khaine"], "Avatar of Khaine");
  assert.equal(necrons.unitAliases["Tétrarque avec linceul de translocalisation"], "Overlord with Translocation Shroud");
  assert.equal(deathGuard.unitAliases["Marines de la Peste"], "Plague Marines");
  assert.equal(drukhari.unitAliases["Dame Malys"], "Lady Malys");
  assert.equal(
    orks.units["Gros Mek avec Kanon Shokk"].equipmentAliases["Outils de Gros Mek"],
    "Big Mek's Toolz"
  );
  assert.equal(
    orks.units["Gros Mek avec Kanon Shokk"].equipmentAliases["Kanon Shokk"],
    "Shokk Attack Gun"
  );
  assert.equal(
    orks.units.Mek.equipmentAliases["Outils de Gros Mek"],
    "Mek's Toolz"
  );
  assert.equal(orks.units.Kamion.equipmentAliases["Gros fling'"], "Dual Big Shoota");
  assert.equal(orks.units.Kamion.equipmentAliases["Roues kloutées"], "Spiked Ram");
  assert.equal(orks.units["Dred eud' la Mort"].equipmentAliases["Gros fling'"], "Big shoota");
  assert.equal(orks.units["Dred eud' la Mort"].equipmentAliases["Lance-rokettes"], "Rokkit launcha");
  assert.equal(orks.units["Dred eud' la Mort"].equipmentAliases["Méga-klateur kustom"], "Kustom mega-blasta");
  assert.equal(orks.units["Kopters d'la Mort"].equipmentAliases["Kalibr'"], "Slugga");
  assert.equal(orks.units["Kopters d'la Mort"].equipmentAliases["Rokettes de kopter"], "Rokkit launcha");
  assert.equal(orks.units["Kopters d'la Mort"].equipmentAliases["Méga-klateur kustom"], "Kustom mega-blasta");
  assert.equal(orks.units["Kopters d'la Mort"].equipmentAliases["Lames kitourn'"], "Spinnin' blades");


  const chaosTitanicus = getDefaultFactionAliases("Chaos - Titanicus Traitoris");
  assert.equal(chaosTitanicus.unitAliases["[FW] Warhound Titan"], "Chaos Warhound Titan");
  assert.equal(chaosTitanicus.modelAliases["[FW] Warhound Titan"], "Chaos Warhound Titan");
  assert.deepEqual(chaosTitanicus.equipmentProfileAliases["Warhound plasma blastgun"], [
    "Warhound plasma blastgun - Standard",
    "Warhound plasma blastgun - Surcharge"
  ]);

  const admech = getDefaultFactionAliases("Imperium - Adeptus Mechanicus");
  assert.equal(admech.unitAliases["Patrouilleurs Skitarii"], "Skitarii Vanguard");
  assert.equal(admech.modelAliases["Vanguard Alpha"], "Skitarii Vanguard Alpha");
  assert.equal(admech.modelAliases["Rangers Skitarii"], "Skitarii Ranger");
  assert.equal(admech.units["Thulia Ghuld"].equipmentAliases["Résonateur à conversion de classe Jericho"], "Jericho-class conversion resonator");
  assert.equal(admech.units["Brècheurs Kataphron"].equipmentAliases["Electrofusil lourd"], "Heavy arc rifle");
  assert.equal(admech.units["Technoprêtre Manipulus"].equipmentAliases["Lance Magnarail"], "Magnarail lance");
  assert.equal(admech.units["Robots Kastelan"].equipmentAliases["Paire de poings de Kastelan"], "Twin Kastelan fist");
  assert.equal(admech.enhancementAliases["[Cohorte Cybernetica] Nécromécanicien"], "Necromechanic");
  assert.equal(admech.units["Thulia Ghuld"].equipmentProfileAliases["Résonateur à conversion de classe Jericho"].length, 2);
  assert.equal(admech.units["Destructeurs Kataphron"].equipmentProfileAliases["Couleuvrine à plasma"].length, 2);

  const tyranids = getDefaultFactionAliases("Xenos - Tyranids");
  assert.equal(tyranids.unitAliases["La Mort Subite"], "Deathleaper");
  assert.equal(tyranids.modelAliases["Le Maître des Essaims"], "The Swarmlord");
  assert.equal(tyranids.modelAliases["Neurotyran"], "Neurotyrant");
  assert.equal(tyranids.modelAliases["Primat Tyranide avec Bioknout"], "Tyranid Prime with Lash Whip");
  assert.equal(tyranids.modelAliases["Bondisseurs de Von ryan"], "Von Ryan's Leaper");
  assert.equal(
    tyranids.units["Emissaire Norne"].equipmentProfileAliases["Vrille Psychique"].length,
    3
  );
  assert.equal(
    tyranids.units["Tueur-Hurleur"].equipmentAliases["Hurlement bioplasmique"],
    "Bio-plasmic scream"
  );
  assert.equal(
    tyranids.units["Genestealers"].equipmentAliases["Serres et griffes de Genestealers"],
    "Genestealers claws and talons"
  );

  assert.equal(drukhari.unitAliases["Saccageur"], "Raider");
  assert.equal(drukhari.unitAliases["Ravageur"], "Ravager");
  assert.equal(drukhari.unitAliases["Fléaux avec armes lourdes"], "Scourges with Heavy Weapons");
  assert.equal(
    drukhari.units["Guerriers Kabalites"].modelAliases["Guerriers Kabalites"],
    "Kabalite Warrior"
  );
  assert.equal(
    drukhari.units["Guerriers Kabalites"].unitEquipmentAssignments["Fusil éclateur"],
    "Kabalite Warrior"
  );
  assert.equal(
    drukhari.units["Fléaux avec armes lourdes"].modelAliases["Fléaux avec armes lourdes"],
    "Scourge"
  );
  assert.equal(
    drukhari.units["Fléaux avec armes lourdes"].unitEquipmentAssignments["Arme de corps à corps"],
    "Scourge"
  );
  assert.equal(drukhari.units["Saccageur"].equipmentAliases["Ailerons acérés"], "Bladevanes and chainsnares");
  assert.equal(drukhari.units["Venom"].equipmentAliases["Ailerons acérés"], "Bladevanes");
  assert.equal(drukhari.units["Ravageur"].equipmentAliases["Ailerons acérés"], "Bladevanes");
  assert.equal(
    drukhari.units["Incubes"].equipmentProfileAliases["Demiklaives"].length,
    2
  );
  assert.equal(
    drukhari.units["Incubes"].unitEquipmentAssignments["Klaive"],
    "Incubi"
  );
  assert.equal(
    drukhari.units["Incubes"].modelAliases["Incubes"],
    "Incubi"
  );
  assert.equal(
    drukhari.units["Incubes"].unitEquipmentAssignments["Klaive"],
    "Incubi"
  );
  assert.equal(
    drukhari.units["Cronos"].equipmentAliases["Tentacules psychophages"],
    "Spirit-leech tentacles"
  );
});

test("Necron aliases do not collapse mutually exclusive wargear into a false equivalent", () => {
  const necrons = getDefaultFactionAliases("Xenos - Necrons");
  assert.equal(necrons.equipmentAliases["Faux du Néant"], "Voidscythe");
  assert.notEqual(necrons.equipmentAliases["Faux du Néant"], "Overlord's blade");
});

test("unknown faction names receive no built-in aliases", () => {
  assert.deepEqual(getDefaultFactionAliases("Unknown Catalogue"), {});
});


test("Agents catalogue includes French aliases for allied Sisters and Grey Knights cards", () => {
  const agents = getDefaultFactionAliases("Imperium - Agents of the Imperium");

  assert.equal(
    agents.unitAliases["Escouade de Soeurs de Bataille"],
    "Sisters of Battle Squad"
  );
  assert.equal(
    agents.modelAliases["Sœur Supérieure"],
    "Sister Superior"
  );
  assert.equal(
    agents.modelAliases["Escouade de Soeurs de Bataille"],
    "Battle Sister"
  );
  assert.equal(agents.equipmentAliases["Bolter"], "Boltgun");
  assert.equal(
    agents.unitAliases["Escouade de Terminators des Grey Knights"],
    "Grey Knights Terminator Squad"
  );
});
