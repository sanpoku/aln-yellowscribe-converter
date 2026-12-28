const { auditAlnRosterPoints, normalizePointsUnitName } = require("./points-audit");

function buildRosterPointsAudit(units, reports, references, options = {}) {
  if (!Array.isArray(units)) {
    throw new Error("Preview ALN units must be an array.");
  }
  const referenceList = Array.isArray(references) ? references : [references];
  const catalogueReference = options.catalogueId
    ? referenceList.find(reference => reference.catalogueId === options.catalogueId)
    : null;
  const fallbackFactionId = catalogueReference?.factionId || null;
  const reportsAligned = Array.isArray(reports) &&
    reports.length === units.length &&
    reports.every((report, index) => {
      const sourceName = normalizePointsUnitName(
        units[index]?.name || units[index]?.sourceName || "Unnamed ALN unit"
      );
      const reportName = normalizePointsUnitName(report?.unit);
      return sourceName === reportName &&
        (report?.sourceIndex === undefined || report.sourceIndex === index);
    });

  const auditUnits = units.map((unit, index) => ({
    ...unit,
    factionId: reportsAligned
      ? (reports[index]?.factionId || unit.factionId || fallbackFactionId)
      : (unit.factionId || null)
  }));

  return auditAlnRosterPoints(auditUnits, referenceList);
}

module.exports = { buildRosterPointsAudit };
