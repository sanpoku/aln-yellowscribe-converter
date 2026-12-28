const { auditAlnRosterPoints, normalizePointsUnitName } = require("./points-audit");

function buildRosterPointsAudit(units, reports, references, options = {}) {
  if (!Array.isArray(units)) {
    throw new Error("Preview ALN units must be an array.");
  }
  const referenceList = Array.isArray(references) ? references : [references];
  const catalogueMatches = options.catalogueId
    ? referenceList.filter(reference => reference.catalogueId === options.catalogueId)
    : [];
  const fallbackFactionId = catalogueMatches.length === 1
    ? catalogueMatches[0].factionId
    : null;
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

  return auditAlnRosterPoints(auditUnits, referenceList, {
    // Preview routing must be grounded in an explicit unit faction or the
    // exact single-root catalogue identity attached above. A one-item
    // reference list is not proof that every source unit belongs to it.
    factionForUnit: unit => unit.factionId || null
  });
}

module.exports = { buildRosterPointsAudit };
