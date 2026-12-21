const crypto = require("crypto");
const esc = value => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");
const uid = () => crypto.randomUUID();

/**
 * Serialize one catalogue-resolved model into the nested selection tree used by
 * BattleScribe/NewRecruit ROS files. This is intentionally isolated from the
 * production converter until a complete, licensed faction catalogue is wired in.
 *
 * selectedOptionIds is an array of exact composite entry paths chosen by the
 * roster. Empty means no optional upgrades are selected.
 */
function serializeResolvedModel(model, options = {}) {
  const number = Number(options.number ?? 1);
  if (!Number.isInteger(number) || number < 1) throw new Error("Model selection count must be a positive integer.");
  if (!model?.entryId || !model?.name) throw new Error("Resolved model must include name and entryId.");
  const selected = new Set(options.selectedOptionIds || []);
  const renderProfile = typeof options.renderProfile === "function" ? options.renderProfile : () => "";
  const type = "model";

  function serializeOption(option, inheritedCount = 1) {
    if (!selected.has(option.entryId)) return "";
    const from = option.from || "entry";
    const attrs = from === "group"
      ? ' entryGroupId="' + esc(option.entryGroupId || "") + '" group="' + esc(option.group || "") + '"'
      : "";
    const profiles = (option.profiles || []).map(renderProfile).join("");
    const nested = (option.selectionGroups || []).map(group => serializeGroup(group)).join("");
    const selections = nested ? "<selections>" + nested + "</selections>" : "";
    return '<selection id="' + uid() + '" name="' + esc(option.name) + '" entryId="' + esc(option.entryId) +
      '" number="' + Number(option.number || inheritedCount || 1) + '" type="' + esc(option.type || "upgrade") +
      '" from="' + esc(from) + '"' + attrs + '><profiles>' + profiles + '</profiles>' + selections + '</selection>';
  }

  function serializeGroup(group) {
    return (group.options || []).map(option => serializeOption(option, option.number || 1)).join("") +
      (group.selectionGroups || []).map(child => serializeGroup(child)).join("");
  }

  const direct = (model.directOptions || []).map(option => serializeOption(option, option.number || 1)).join("");
  const grouped = (model.selectionGroups || []).map(group => serializeGroup(group)).join("");
  const children = direct + grouped;
  const profiles = (model.profiles || []).map(renderProfile).join("");
  const from = model.from || "entry";
  const attrs = from === "group"
    ? ' entryGroupId="' + esc(model.entryGroupId || "") + '" group="' + esc(model.group || "") + '"'
    : "";
  return '<selection id="' + uid() + '" name="' + esc(model.name) + '" entryId="' + esc(model.entryId) +
    '" number="' + number + '" type="' + type + '" from="' + esc(from) + '"' + attrs +
    '><profiles>' + profiles + '</profiles>' +
    (children ? '<selections>' + children + '</selections>' : "") + '</selection>';
}

module.exports = { serializeResolvedModel };
