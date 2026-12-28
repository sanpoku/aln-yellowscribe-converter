const normalizeName = value => String(value ?? "")
  .normalize("NFKD")
  .replace(/[\u0300-\u036f]/g, "")
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, " ")
  .trim()
  .replace(/\s+/g, " ");

function parseIntegerInput(value) {
  if (typeof value !== "number" && typeof value !== "string") return NaN;
  if (typeof value === "string" && value.trim() === "") return NaN;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : NaN;
}

function validateReference(reference) {
  if (!reference || reference.schemaVersion !== 1) {
    throw new Error("A version 1 official points reference is required.");
  }
  if (!reference.factionId || !Array.isArray(reference.entries)) {
    throw new Error("The points reference must define a factionId and entries array.");
  }
  return reference;
}

function findEntry(unit, reference) {
  const name = normalizeName(unit?.name);
  if (!name) return null;
  return reference.entries.find(entry => {
    const names = [entry.name, ...(entry.aliases || [])];
    return names.some(candidate => normalizeName(candidate) === name);
  }) || null;
}

function expectedCost(entry, modelCount, unitOrdinal) {
  const tiered = (entry.unitCountCosts || []).find(cost =>
    unitOrdinal >= Number(cost.unitNumberFrom || 1) &&
    unitOrdinal <= Number(cost.unitNumberTo ?? Number.MAX_SAFE_INTEGER) &&
    Number(cost.models) === modelCount
  );
  if (tiered) return tiered;
  if ((entry.unitCountCosts || []).length) return null;
  return (entry.costs || []).find(cost => Number(cost.models) === modelCount) || null;
}


function resolveWargearSurcharge(unit, entry) {
  const items = Array.isArray(unit?.equipmentItems) ? unit.equipmentItems : [];
  if (!items.length) return { supported: true, points: 0 };
  if (entry.wargearPricing === "included" ||
      entry.wargearPricing === "not_applicable") {
    return { supported: true, points: 0 };
  }
  if (entry.wargearPricing !== "separately_priced" ||
      !Array.isArray(entry.wargearCosts) ||
      !entry.wargearCosts.length) {
    return { supported: false, points: null };
  }

  let total = 0;
  for (const item of items) {
    const itemName = normalizeName(item?.name);
    if (!itemName) return { supported: false, points: null };
    const matches = entry.wargearCosts.filter(rule =>
      [rule.name, ...(rule.aliases || [])]
        .some(candidate => normalizeName(candidate) === itemName)
    );
    if (matches.length !== 1) return { supported: false, points: null };

    const quantity = parseIntegerInput(item.count ?? 1);
    const pointsPerItem = parseIntegerInput(matches[0].pointsPerItem);
    if (!Number.isSafeInteger(quantity) || quantity < 1 ||
        !Number.isSafeInteger(pointsPerItem) || pointsPerItem < 0) {
      return { supported: false, points: null };
    }
    total += quantity * pointsPerItem;
    if (!Number.isSafeInteger(total)) return { supported: false, points: null };
  }
  return { supported: true, points: total };
}

function auditAlnUnitPoints(unit, rawReference, options = {}) {
  const reference = validateReference(rawReference);
  const actualPoints = parseIntegerInput(unit?.points);
  const modelCount = parseIntegerInput(unit?.models);
  const unitOrdinal = Number(options.unitOrdinal || 1);

  if (!Number.isInteger(actualPoints) || actualPoints < 0) {
    return {
      status: "unverifiable_invalid_aln_points",
      unit: String(unit?.name || ""),
      actualPoints: null,
      expectedPoints: null,
      delta: null,
      reference: referenceMetadata(reference)
    };
  }
  if (!Number.isInteger(modelCount) || modelCount < 1) {
    return {
      status: "unverifiable_invalid_model_count",
      unit: String(unit?.name || ""),
      actualPoints,
      expectedPoints: null,
      delta: null,
      reference: referenceMetadata(reference)
    };
  }

  const entry = findEntry(unit, reference);
  if (!entry) {
    return {
      status: "unverifiable_missing_reference",
      unit: String(unit?.name || ""),
      actualPoints,
      expectedPoints: null,
      delta: null,
      reference: referenceMetadata(reference)
    };
  }

  const cost = expectedCost(entry, modelCount, unitOrdinal);
  if (!cost) {
    const hasOrdinalBands = (entry.unitCountCosts || []).length > 0;
    return {
      status: hasOrdinalBands
        ? "unverifiable_unit_ordinal"
        : "unverifiable_model_count",
      unit: String(unit?.name || ""),
      referenceUnit: entry.name,
      actualPoints,
      expectedPoints: null,
      delta: null,
      reference: referenceMetadata(reference)
    };
  }

  const basePoints = parseIntegerInput(cost.points);
  if (!Number.isSafeInteger(basePoints) || basePoints < 0) {
    throw new Error("Invalid official points value for " + entry.name + ".");
  }
  const wargear = resolveWargearSurcharge(unit,entry);
  if (!wargear.supported) {
    return {
      status: "unverifiable_wargear",
      unit: String(unit?.name || ""),
      referenceUnit: entry.name,
      actualPoints,
      expectedPoints: basePoints,
      delta: null,
      reference: referenceMetadata(reference)
    };
  }
  const expectedPoints = basePoints + wargear.points;
  if (!Number.isSafeInteger(expectedPoints)) {
    throw new Error("Official points total exceeds the safe integer range for " + entry.name + ".");
  }
  const delta = actualPoints - expectedPoints;
  return {
    status: delta === 0 ? "verified_match" : "mismatch",
    unit: String(unit?.name || ""),
    referenceUnit: entry.name,
    modelCount,
    unitOrdinal,
    basePoints,
    wargearSurchargePoints: wargear.points,
    actualPoints,
    expectedPoints,
    delta,
    reference: referenceMetadata(reference)
  };
}

function referenceMetadata(reference) {
  return {
    factionId: reference.factionId,
    factionName: reference.factionName || reference.factionId,
    document: reference.document,
    documentVersion: reference.documentVersion,
    rulesUpdateVersion: reference.rulesUpdateVersion,
    retrievedAt: reference.retrievedAt,
    sourceUrl: reference.sourceUrl
  };
}

function auditAlnRosterPoints(units, references, options = {}) {
  if (!Array.isArray(units)) throw new Error("Roster units must be an array.");
  const referenceList = Array.isArray(references) ? references : [references];
  const byFaction = new Map();
  for (const reference of referenceList) {
    validateReference(reference);
    if (byFaction.has(reference.factionId)) {
      throw new Error("Duplicate official points reference for faction " + reference.factionId + ".");
    }
    byFaction.set(reference.factionId, reference);
  }
  const ordinals = new Map();

  const results = units.map(unit => {
    const factionId = typeof options.factionForUnit === "function"
      ? options.factionForUnit(unit)
      : unit.factionId || (referenceList.length === 1 ? referenceList[0].factionId : null);
    const reference = byFaction.get(factionId);
    if (!reference) {
      const parsedPoints = parseIntegerInput(unit?.points);
      const actualPoints = Number.isSafeInteger(parsedPoints) && parsedPoints >= 0
        ? parsedPoints
        : null;
      return {
        status: factionId
          ? "unverifiable_missing_reference"
          : "unverifiable_missing_faction_reference",
        unit: String(unit?.name || ""),
        actualPoints: Number.isFinite(actualPoints) ? actualPoints : null,
        expectedPoints: null,
        delta: null,
        reference: { factionId: factionId || null }
      };
    }
    const matchedEntry = findEntry(unit, reference);
    const ordinalKey = matchedEntry ? normalizeName(matchedEntry.name) : normalizeName(unit?.name);
    const key = factionId + "::" + ordinalKey;
    const ordinal = (ordinals.get(key) || 0) + 1;
    ordinals.set(key, ordinal);
    return auditAlnUnitPoints(unit, reference, { unitOrdinal: ordinal });
  });

  const verified = results.filter(result => result.status === "verified_match");
  const mismatches = results.filter(result => result.status === "mismatch");
  const unverifiable = results.filter(result => result.status.startsWith("unverifiable_"));
  return {
    results,
    summary: {
      totalUnits: results.length,
      verifiedMatches: verified.length,
      mismatches: mismatches.length,
      unverifiable: unverifiable.length,
      actualPointsTotal: results.reduce((sum, result) =>
        sum + (Number.isFinite(result.actualPoints) ? result.actualPoints : 0), 0),
      verifiedReferencePointsTotal: verified.reduce((sum, result) =>
        sum + result.expectedPoints, 0)
    }
  };
}

module.exports = {
  auditAlnUnitPoints,
  auditAlnRosterPoints,
  normalizePointsUnitName: normalizeName
};
