const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const GAME_SYSTEM_ID = "sys-352e-adc2-7639-d610";
const NS = "http://www.battlescribe.net/schema/rosterSchema";
const esc = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const uid = () => crypto.randomUUID();

function htmlToLines(html) {
  const cheerio = require("cheerio");
  const $ = cheerio.load(html);
  $("script,style,noscript,nav,footer,header,form,iframe").remove();
  const blocks = new Set(["address","article","aside","blockquote","br","dd","dl","dt","fieldset","figcaption","figure","h1","h2","h3","h4","hr","li","main","ol","p","section","table","tbody","tr","ul"]);
  let out = "";
  function walk(node) {
    if (node.type === "text") { out += node.data.replace(/\u00a0/g, " "); return; }
    if (node.type !== "tag" && node.type !== "root") return;
    const tag = node.name?.toLowerCase();
    if (blocks.has(tag)) out += "\n";
    else if (tag === "div" || tag === "td" || tag === "th" || tag === "span") out += " ";
    for (const child of node.children || []) walk(child);
    if (blocks.has(tag)) out += "\n";
    else if (tag === "div" || tag === "td" || tag === "th" || tag === "span") out += " ";
  }
  walk($("body")[0] || $.root()[0]);
  return out.split(/\r?\n/).map(x => x.replace(/\s+/g, " ").trim()).filter(Boolean);
}
function parseStatLine(line) {
  const tokens = line.trim().split(/\s+/);
  if (tokens.length < 6) return null;
  const [m,t,sv,w,ld,oc] = tokens;
  if (!/^\d+"?$/.test(m) || !/^\d+$/.test(t) || !/^\d+\+/.test(sv) || !/^\d+$/.test(w) || !/^\d+\+?$/.test(ld) || !/^\d+$/.test(oc)) return null;
  return { M:m, T:t, SV:sv, W:w, LD:ld, OC:oc, InvSv: sv.includes("/") ? sv.split("/")[1] : "" };
}
function parseWeapon(line) {
  const melee = line.match(/^(.*?)\s+(Mêlée|Melee)\s+(\d+)\s+(\d+\+)\s+(\d+)\s+(-?\d+)\s+(\d+|D\d+(?:[+-]\d+)?)(?:\s+(.*))?$/i);
  if (melee && melee[1].trim()) {
    return { name: melee[1].trim(), Range: "Mêlée", A: melee[3], BSWS: melee[4], S: melee[5], AP: melee[6], D: melee[7], Keywords: (melee[8] || "-").trim() || "-" };
  }
  const ranged = line.match(/^(.*?)\s+(\d+)\s+(\d+|D\d+(?:[+-]\d+)?)\s+(\d+\+)\s+(\d+)\s+(-?\d+)\s+(\d+|D\d+(?:[+-]\d+)?)(?:\s+(.*))?$/i);
  if (!ranged || !ranged[1].trim()) return null;
  return { name: ranged[1].trim(), Range: ranged[2], A: ranged[3], BSWS: ranged[4], S: ranged[5], AP: ranged[6], D: ranged[7], Keywords: (ranged[8] || "-").trim() || "-" };
}
function parseUnitCount(name) {
  const match = name.match(/\((\d+)\)\s*$/);
  return match ? Number(match[1]) : 1;
}
function parseUnitHeading(line) {
  const m = line.match(/^(.*?)\s+([\d][\d\s,]*)\s*(?:pts?)?$/i);
  if (!m || !m[1].trim()) return null;
  const copiesMatch = m[1].match(/^\[\s*(\d+)\s*[xX]\s*\]\s*/);
  const copies = copiesMatch ? Number(copiesMatch[1]) : 1;
  const name = m[1].replace(/^\[\s*\d+\s*[xX]\s*\]\s*/, "").trim();
  const points = Number(m[2].replace(/[\s,]/g, ""));
  if (!name || !Number.isFinite(points) || points > 10000 || copies < 1 || copies > 20) return null;
  return { name, points, copies };
  return { name, points };
}
function parseAlnHtml(html) {
  const lines = htmlToLines(html);
  const units = [];
  const warnings = [];
  const sectionNames = new Set(["Héros épiques","Héros","Ligne","Infanterie","Cavalerie","Véhicules","Monstres","Transports","Appui","Soutien","Attaque rapide","Élite","Seigneur de guerre","Fortifications","Autres"]);
  const starts = [];
  let category = "Unités";
  let faction = "";
  let armyPoints = null;

  const header = ["M","E","SV","PV","CD","CO"];
  function tokensFrom(start, maxLines = 14) {
    return lines.slice(start, start + maxLines).join(" ").replace(/\s+/g, " ").trim().split(" ");
  }
  function lineAfterTokens(start, count) {
    let found = 0;
    for (let k = start; k < lines.length; k++) {
      found += lines[k].split(/\s+/).filter(Boolean).length;
      if (found >= count) return k + 1;
    }
    return lines.length;
  }

  for (let i = 0; i < lines.length; i++) {
    if (sectionNames.has(lines[i])) category = lines[i];
    const factionMatch = lines[i].match(/Mots-clés de faction\s*:\s*(.+)$/i);
    if (factionMatch) {
      const values = factionMatch[1].split(/[,;]/).map(x => x.trim()).filter(Boolean);
      if (values.length) faction = values[values.length - 1];
    }
    const total = lines[i].match(/^Points\s*[:|]\s*(\d+)/i);
    if (total) armyPoints = Number(total[1]);

    const candidate = tokensFrom(i);
    if (candidate.length < 12 || !header.every((v, n) => candidate[n]?.toUpperCase() === v)) continue;
    const statLine = candidate.slice(6, 12).join(" ");
    const stats = parseStatLine(statLine);
    if (!stats) continue;

    let heading = null;
    let headingIndex = i - 1;
    for (let back = 1; back <= 5 && i - back >= 0; back++) {
      const joined = lines.slice(i - back, i).join(" ").replace(/\s+/g, " ").trim();
      const parsed = parseUnitHeading(joined);
      if (parsed) { heading = parsed; headingIndex = i - back; break; }
    }
    if (!heading) continue;
    const dataEnd = lineAfterTokens(i, 12);
    if (!starts.some(s => s.index === headingIndex)) starts.push({ index: headingIndex, dataEnd, heading, stats, category });
  }

  starts.sort((a,b) => a.index - b.index);
  for (let n = 0; n < starts.length; n++) {
    const s = starts[n], end = starts[n + 1]?.index ?? lines.length;
    const block = lines.slice(s.dataEnd, end);
    const weapons = [], abilities = [], equipment = [], keywords = [], unitWarnings = [];
    let inWeapons = true;
    for (const line of block) {
      if (line.startsWith("Portée") && line.includes("A") && line.includes("C/T") && line.includes("PA")) { continue; }
      if (/^(Equipement|Équipement)\s*:/i.test(line)) { inWeapons = false; equipment.push(line.split(":").slice(1).join(":").trim()); continue; }
      if (/^Aptitudes\s*:/i.test(line)) { inWeapons = false; abilities.push(...line.split(":").slice(1).join(":").split(/,\s*/).map(x => x.trim()).filter(Boolean)); continue; }
      if (/^Mots-clés de faction\s*:/i.test(line)) { continue; }
      if (/^Mots-clés\s*:/i.test(line)) { keywords.push(...line.split(":").slice(1).join(":").split(/[,;]/).map(x => x.trim()).filter(Boolean)); continue; }
      if (inWeapons) {
        const weapon = parseWeapon(line);
        if (weapon) weapons.push(weapon);
      }
    }
    if (!weapons.length) unitWarnings.push("Aucune arme détectée dans le profil ALN.");
    if (!abilities.length) unitWarnings.push("Aucune aptitude détectée.");
    const unitName = s.heading.name.replace(/\s+\\[.*\\]$/, "");
    const parsedUnit = {
      name: unitName, points: s.heading.points, models: parseUnitCount(unitName), category: s.category,
      stats: s.stats, weapons, abilities: [...new Set(abilities)], equipment, keywords: [...new Set(keywords)], warnings: unitWarnings
    };
    for (let copy = 0; copy < s.heading.copies; copy++) units.push({ ...parsedUnit, warnings: [...unitWarnings] });
  }

  if (!faction) {
    const factionLine = lines.find(x => /^Mots-clés de faction\s*:/i.test(x));
    if (factionLine) {
      const values = factionLine.split(":").slice(1).join(":").trim().split(/[,;]/).map(x => x.trim()).filter(Boolean);
      faction = values[values.length - 1] || "";
    }
  }
  if (!faction) warnings.push("Faction non identifiée automatiquement à partir de la page.");
  if (!armyPoints) armyPoints = units.reduce((sum, u) => sum + u.points, 0);
  if (!units.length) warnings.push("Le format de cette page ALN n'a pas été reconnu.");
  return { title: "Liste ALN", faction: faction || "Non spécifiée", points: armyPoints, units, warnings, sourceUrl: "" };
}
const PROFILE_TYPE_IDS = {
  "Unit": "c547-1836-d8a-ff4f",
  "Abilities": "9cc3-6d83-4dd3-9b64",
  "Ranged Weapons": "f77d-b953-8fa4-b762",
  "Melee Weapons": "8a40-4aaa-c780-9046"
};
const CHARACTERISTIC_TYPE_IDS = {};
const MELEE_CHARACTERISTIC_TYPE_IDS = {
  Range: "914c-b413-91e3-a132", A: "2337-daa1-6682-b110",
  WS: "95d1-95f-45b4-11d6", S: "ab33-d393-96ce-ccba",
  AP: "41a0-1301-112a-e2f2", D: "3254-9fe6-d824-513e",
  Keywords: "893f-9000-ccf7-648e"
};
function profile(name, typeName, characteristics) {
  const typeIds = typeName === "Melee Weapons" ? MELEE_CHARACTERISTIC_TYPE_IDS : CHARACTERISTIC_TYPE_IDS;
  const chars = Object.entries(characteristics).map(([k,v]) =>
    `<characteristic name="${esc(k)}"${typeIds[k] ? ` typeId="${typeIds[k]}"` : ""}>${esc(v)}</characteristic>`
  ).join("");
  return `<profile id="${uid()}" name="${esc(name)}" hidden="false" typeId="${PROFILE_TYPE_IDS[typeName] || uid()}" typeName="${esc(typeName)}" from="entry"><characteristics>${chars}</characteristics></profile>`;
}
function abilityProfiles(names) {
  return names.map(name => profile(name, "Abilities", { Description:"Description complète non fournie par la page ALN." })).join("");
}
function weaponProfile(w) {
  return profile(w.name, /mêlée|melee/i.test(w.Range) ? "Melee Weapons" : "Ranged Weapons", {
    Range:w.Range, A:w.A, [ /mêlée|melee/i.test(w.Range) ? "WS" : "BS" ]:w.BSWS, S:w.S, AP:w.AP, D:w.D, Keywords:w.Keywords
  });
}
const DARK_ANGELS_CATALOGUE = {
  id: "470a-6daa-9014-12df", revision: "21",
  name: "Imperium - Adeptus Astartes - Dark Angels",
  forceEntryId: "bb9d-299a-ed60-2d8a", costTypeId: "51b2-306e-1021-d207",
  units: {
    "Lion El'Jonson": { entryId: "b74b-59ba-5719-319d::15d3-ebc7-d28b-daf4", type: "model" },
    "Intercessor Squad": {
      entryId: "85b1-eb9a-17a6-e5be::8da0-4570-c3c-819f", type: "unit",
      group: "Intercessors", groupId: "85b1-eb9a-17a6-e5be::e371-90b3-5640-949",
      models: [
        { name: "Intercessor Sergeant", entryId: "85b1-eb9a-17a6-e5be::8ea3-b125-7273-5ffb", count: 1 },
        { name: "Intercessor", entryId: "85b1-eb9a-17a6-e5be::420-464f-93cb-e019", count: "remaining" }
      ]
    },
    "Bladeguard Veteran Squad": {
      entryId: "be1a-7188-94e5-3cfe::7044-bf1-f949-c32d", type: "unit",
      group: "Bladeguard Veterans", groupId: "be1a-7188-94e5-3cfe::fa1c-b448-12fa-e1d6",
      models: [
        { name: "Bladeguard Veteran Sergeant", entryId: "be1a-7188-94e5-3cfe::ca9e-52d-14-a439", count: 1 },
        { name: "Bladeguard Veterans", entryId: "be1a-7188-94e5-3cfe::48fe-1424-5571-d7ee", count: "remaining" }
      ]
    },
    "Azrael": {
      entryId: "f6b9-ebd3-b25d-5ea8::81bd-ce4e-229f-a88", type: "model",
      upgrades: [
        { name: "Lion's Wrath", entryId: "f6b9-ebd3-b25d-5ea8::b4a7-5f8-b8d1-f3d7", profile: { typeName: "Ranged Weapons", characteristics: { Range: "24\"", A: "2", BS: "2+", S: "8", AP: "-3", D: "2", Keywords: "Anti-Infantry 4+, Devastating Wounds, Rapid Fire 1, Sustained Hits 1" } } },
        { name: "The Sword of Secrets", entryId: "f6b9-ebd3-b25d-5ea8::5846-a08b-2bb7-ec5a", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "6", WS: "2+", S: "6", AP: "-4", D: "2", Keywords: "Devastating Wounds, Sustained Hits 1" } } }
      ]
    },
    "Bladeguard Ancient": { entryId: "b596-18b1-d905-fd1d::9ca5-e5f4-f85d-bcca", type: "model" },
    "Apothecary": { entryId: "a74c-27a6-a054-e13c::8a9d-11f-fad-bd0f", type: "model" },
    "Chaplain": { entryId: "dfb5-f763-308d-e0d9::ceb5-55c7-2d49-d952", type: "model" },
    "Deathwing Knights": {
      entryId: "f474-4b0b-6292-38aa::a6cc-9a65-dbf1-71b0", type: "unit",
      group: "Deathwing Knights", groupId: "f474-4b0b-6292-38aa::5f7f-d291-8829-78e8",
      models: [
        { name: "Deathwing Knight", entryId: "f474-4b0b-6292-38aa::20cc-2680-4131-5b03", count: "remaining", weapon: { name: "Mace of Absolution", entryId: "f474-4b0b-6292-38aa::fb0b-108e-fa29-f212", groupId: "f474-4b0b-6292-38aa::7e6f-ec47-3c0a-4639", group: "Unit Weapon Options", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "4", WS: "2+", S: "6", AP: "-2", D: "2", Keywords: "Anti-Monster/Vehicle 4+" } } } },
        { name: "Knight Master", entryId: "f474-4b0b-6292-38aa::d332-e963-4e2e-35df", count: 1, weapon: { name: "Great Weapon of the Unforgiven", entryId: "f474-4b0b-6292-38aa::eb18-22be-ad2a-64a2", groupId: "f474-4b0b-6292-38aa::e259-c15b-19f6-e269", group: "Master Weapon Option", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "5", WS: "2+", S: "6", AP: "-2", D: "2", Keywords: "Devastating Wounds, Sustained Hits 1" } } } }
      ]
    },
    "Belial": {
      entryId: "f843-63ab-9fd1-7bc7::bf62-244b-f9db-6cf", type: "model",
      upgrades: [
        { name: "Master-crafted storm bolter", entryId: "f843-63ab-9fd1-7bc7::4333-4e21-ec79-e05d", profile: { typeName: "Ranged Weapons", characteristics: { Range: "24\"", A: "2", BS: "2+", S: "5", AP: "-1", D: "2", Keywords: "Precision" } } },
        { name: "The Sword of Silence", entryId: "f843-63ab-9fd1-7bc7::1914-5431-ff58-3bc0", profile: { typeName: "Melee Weapons", characteristics: { Range: "Melee", A: "6", WS: "2+", S: "6", AP: "-3", D: "2", Keywords: "" } } }
      ]
    },
    "Hellblaster Squad": {
      entryId: "4c8-e877-566b-a1ee::7102-b3a4-9bfc-1b84", type: "unit",
      group: "Hellblasters", groupId: "4c8-e877-566b-a1ee::622e-57d8-e77f-3e36",
      models: [
        { name: "Hellblaster", entryId: "4c8-e877-566b-a1ee::1e78-8fcd-1fa7-ec47", count: "remaining" },
        { name: "Hellblaster Sergeant", entryId: "4c8-e877-566b-a1ee::615a-3536-201a-64e4", count: 1 }
      ]
    },
    "Redemptor Dreadnought": { entryId: "fcb6-80ca-22a-4771::1d94-b3c8-9205-827e", type: "model" }
  }
};
const canonicalUnitName = name => String(name || "").replace(/[’‘]/g, "'").replace(/\s*\(\d+\)\s*$/, "").trim();

const CATALOGUE_TEMPLATES = [
  { key: "aeldari", file: "aeldari-reference.ros", faction: /aeldari|eldar|asuryani/i },
  { key: "dark-angels", file: "dark-angels-reference.ros", faction: /dark angels/i }
];

function normalizeMatchName(value) {
  return String(value || "")
    .replace(/[’‘]/g, "'")
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/\s*:\s*$/, "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function loadCatalogueTemplate(data) {
  const cheerio = require("cheerio");
  const parsedUnits = (data.units || []).map(u => normalizeMatchName(canonicalUnitName(u.name)));
  const ranked = CATALOGUE_TEMPLATES.map(template => {
    const file = path.join(__dirname, "catalogues", template.file);
    if (!fs.existsSync(file)) return { ...template, score: -1, missing: parsedUnits };
    const $ = cheerio.load(fs.readFileSync(file, "utf8"), { xmlMode: true, decodeEntities: false });
    const $force = $("roster").children("forces").children("force").first();
    const $selections = $force.children("selections").children("selection");
    const available = $selections.toArray()
      .filter(el => ["model", "unit"].includes($(el).attr("type")))
      .map(el => normalizeMatchName($(el).attr("name")));
    const missing = parsedUnits.filter(name => !available.includes(name));
    const score = parsedUnits.length - missing.length;
    return { ...template, $, $force, $selections, score, missing };
  }).sort((a,b) => b.score - a.score);
  const selected = ranked[0];
  if (!selected || selected.score !== parsedUnits.length) {
    const factionTemplate = ranked.find(t => t.faction.test(data.faction || ""));
    const best = factionTemplate || selected;
    const missing = (best?.missing || parsedUnits).filter(Boolean);
    throw new Error(
      "Le catalogue de cette faction ne contient pas encore toutes les unités de la liste" +
      (missing.length ? " : " + missing.join(", ") : "") +
      ". Ajoute un export NewRecruit de référence pour compléter ce catalogue."
    );
  }
  return selected;
}

function buildRosterXml(data) {
  if (!data.units?.length) throw new Error("La liste ne contient aucune unité à exporter.");
  const template = loadCatalogueTemplate(data);
  const $ = template.$;
  const $roster = $("roster").first();
  const $force = template.$force;
  const original = template.$selections.toArray();
  const configuration = original
    .filter(el => !["model", "unit"].includes($(el).attr("type")))
    .map(el => $(el).clone());
  const unitEntries = original
    .filter(el => ["model", "unit"].includes($(el).attr("type")));
  const used = new Map();
  const outputUnits = [];

  for (const unit of data.units) {
    const key = normalizeMatchName(canonicalUnitName(unit.name));
    const matches = unitEntries.filter(el => normalizeMatchName($(el).attr("name")) === key);
    if (!matches.length) throw new Error("Unité absente du catalogue : " + unit.name);
    const index = used.get(key) || 0;
    const source = matches[Math.min(index, matches.length - 1)];
    used.set(key, index + 1);
    const $copy = $(source).clone();
    const points = Number(unit.points);
    if (Number.isFinite(points)) {
      let $cost = $copy.children("costs").children("cost").first();
      if (!$cost.length) {
        if (!$copy.children("costs").length) $copy.append("<costs></costs>");
        $copy.children("costs").append('<cost name="pts" typeId="51b2-306e-1021-d207" value="' + points + '"/>');
      } else {
        $cost.attr("value", String(points));
      }
    }
    outputUnits.push($copy);
  }

  let $selectionContainer = $force.children("selections").first();
  if (!$selectionContainer.length) {
    $selectionContainer = $("<selections></selections>");
    $force.append($selectionContainer);
  }
  $selectionContainer.empty();
  for (const $selection of [...configuration, ...outputUnits]) $selectionContainer.append($selection);

  const total = Number.isFinite(Number(data.points))
    ? Number(data.points)
    : data.units.reduce((sum, unit) => sum + (Number(unit.points) || 0), 0);
  $roster.attr("id", uid());
  $roster.attr("name", data.title || "Liste ALN");
  $roster.attr("generatedBy", "ArmyBridge");
  $force.attr("id", uid());
  const $rootCost = $roster.children("costs").children("cost").first();
  if ($rootCost.length) $rootCost.attr("value", String(total));
  else {
    if (!$roster.children("costs").length) $roster.prepend("<costs></costs>");
    $roster.children("costs").append('<cost name="pts" typeId="51b2-306e-1021-d207" value="' + total + '"/>');
  }

  return $.xml();
}
module.exports = { parseAlnHtml, buildRosterXml };
