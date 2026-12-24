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
function serializeResolvedOptions(model, options = {}) {
  if (!model || typeof model !== "object") {
    throw new Error("Resolved catalogue options require a model or unit entry.");
  }
  const selected = new Set(options.selectedOptionIds || []);
  const selectedOptionCounts = options.selectedOptionCounts || {};
  const renderProfile = typeof options.renderProfile === "function" ? options.renderProfile : () => "";

  function optionCount(option, inheritedCount) {
    const override = selectedOptionCounts instanceof Map
      ? selectedOptionCounts.get(option.entryId)
      : selectedOptionCounts[option.entryId];
    const count = override === undefined ? Number(option.number || inheritedCount || 1) : Number(override);
    if (!Number.isInteger(count) || count < 1) {
      throw new Error("Selected option count must be a positive integer for " + option.name + ".");
    }
    return count;
  }

  function serializeOption(option, inheritedCount = 1) {
    if (!selected.has(option.entryId)) return "";
    const from = option.from || "entry";
    const count = optionCount(option, inheritedCount);
    const attrs = from === "group"
      ? ' entryGroupId="' + esc(option.entryGroupId || "") + '" group="' + esc(option.group || "") + '"'
      : "";
    const profiles = (option.profiles || []).map(renderProfile).join("");
    const nested = (option.selectionGroups || []).map(group => serializeGroup(group)).join("");
    const selections = nested ? "<selections>" + nested + "</selections>" : "";
    return '<selection id="' + uid() + '" name="' + esc(option.name) + '" entryId="' + esc(option.entryId) +
      '" number="' + count + '" type="' + esc(option.type || "upgrade") +
      '" from="' + esc(from) + '"' + attrs + '><profiles>' + profiles + '</profiles>' + selections + '</selection>';
  }

  function serializeGroup(group) {
    return (group.options || []).map(option => serializeOption(option, option.number || 1)).join("") +
      (group.selectionGroups || []).map(child => serializeGroup(child)).join("");
  }

  const direct = (model.directOptions || []).map(option => serializeOption(option, option.number || 1)).join("");
  const grouped = (model.selectionGroups || []).map(group => serializeGroup(group)).join("");
  return direct + grouped;
}

/**
 * Serialize one catalogue-resolved model into the nested selection tree used by
 * BattleScribe/NewRecruit ROS files.
 */
function serializeResolvedModel(model, options = {}) {
  const number = Number(options.number ?? 1);
  if (!Number.isInteger(number) || number < 1) throw new Error("Model selection count must be a positive integer.");
  if (!model?.entryId || !model?.name) throw new Error("Resolved model must include name and entryId.");
  const children = serializeResolvedOptions(model,options);
  const renderProfile = typeof options.renderProfile === "function" ? options.renderProfile : () => "";
  const profiles = [...(model.profiles || []), ...(options.extraProfiles || [])].map(renderProfile).join("");
  const categoryContent = typeof options.renderCategories === "function"
    ? options.renderCategories(model.categoryLinks || [])
    : "";
  const categories = categoryContent
    ? "<categories>" + categoryContent + "</categories>"
    : "";
  const from = model.from || "entry";
  const attrs = from === "group"
    ? ' entryGroupId="' + esc(model.entryGroupId || "") + '" group="' + esc(model.group || "") + '"'
    : "";
  return '<selection id="' + uid() + '" name="' + esc(model.name) + '" entryId="' + esc(model.entryId) +
    '" number="' + number + '" type="model" from="' + esc(from) + '"' + attrs +
    '><profiles>' + profiles + '</profiles>' + categories +
    (children ? '<selections>' + children + '</selections>' : "") + '</selection>';
}

module.exports = { serializeResolvedModel, serializeResolvedOptions };
