const { auditAlnRosterPoints } = require("./points-audit");

function buildRosterPointsAudit(units, reports, references, options = {}) {
  if (!Array.isArray(units)) {
    throw new Error("Preview ALN units must be an array.");
  }
  const referenceList = Array.isArray(references) ? references : [references];
  const catalogueReference = options.catalogueId
    ? referenceList.find(reference => reference.catalogueId === options.catalogueId)
    : null;
  const fallbackFactionId = catalogueReference?.factionId || null;
  const reportsAligned = Array.isArray(reports) && reports.length === units.length;

  const auditUnits = units.map((unit, index) => ({
    ...unit,
    factionId: reportsAligned
      ? (reports[index]?.factionId || unit.factionId || fallbackFactionId)
      : (unit.factionId || null)
  }));

  return auditAlnRosterPoints(auditUnits, referenceList);
}

module.exports = { buildRosterPointsAudit };
