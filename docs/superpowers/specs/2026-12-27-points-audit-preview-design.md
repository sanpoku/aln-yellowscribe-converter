# Points audit in catalogue preview

## Intent

Expose the existing independent Games Workshop points audit in ArmyBridge's catalogue preview so a user can see which ALN unit costs are verified, mismatched, or not yet covered by an official snapshot before downloading a YellowScribe archive.

## Goals

- Return a points-audit result alongside both automatic multi-faction and uploaded single-catalogue previews.
- Route each unit to its exact official faction reference, using the multi-faction resolver's per-unit `factionId` when available.
- For uploaded single-catalogue previews, identify a supported points reference only through an exact catalogue ID recorded in the official snapshot.
- Display per-unit status and aggregate counts in the existing preview report.
- Keep the audit informational: it must not change ALN values, alter ROSZ costs, change `ok`, or block an otherwise valid export.
- Clearly label unsupported factions and unknown wargear as not verifiable.

## Non-goals

- Expanding the official points database beyond its existing Titan Legions and Chaos Titan Legions coverage.
- Automatically correcting any ALN unit or roster cost.
- Treating a BattleScribe catalogue XML as an official points source.
- Blocking downloads because an official reference is absent or because the audit detects a mismatch.
- Validating the total army points against ALN's roster total; this increment compares unit costs only.

## Design choices

1. **Audit at preview time, not during serialization.** The server already has parsed ALN units and per-unit resolution reports at both preview endpoints. This keeps points verification separate from catalogue resolution and archive generation.
2. **Use explicit identity only.** Automatic multi-faction reports carry `factionId`. Uploaded packs are mapped only when their root catalogue ID exactly matches a `catalogueId` stored in the pinned official points snapshot. No fuzzy faction inference is allowed.
3. **Advisory presentation.** A mismatch or missing reference is visible but does not change `resolution.ready` or the export button state. Existing ambiguous catalogue mapping safeguards remain untouched.
4. **Preserve source values.** Audit records include ALN points and expected official points; no mutation or correction is performed.

## Preview response

Add `pointsAudit` with `summary` and an index-aligned `results` array. Each result uses the existing audit status vocabulary. The browser renders a short summary and one status line per unit.

If a report array is not exactly aligned with the source ALN unit array, do not apply positional faction routing. Those units remain `unverifiable_missing_faction_reference`.

## Verification

- Unit tests cover exact Imperial and Chaos routing, exact catalogue-ID fallback, missing faction snapshots, mismatches, and report-array misalignment.
- Existing Titan integration fixtures continue to prove official values.
- The full branch suite and syntax checks run in GitHub Actions.
