# PROJECT OS real-result adapter — specification

**Status:** FEATURE CANDIDATE. This is a validator interface, not a module executor.

## Why
The HTML simulator must not claim that its invented decisions are actual module outputs. A real result must be captured from the target project and attributed to its original source, then checked against the pinned contract.

## JSON input

```json
{
  "schema": "promptvn.module-results.v1",
  "source": {
    "project": "actual-project",
    "repo": "owner/repo",
    "branch": "feature",
    "commit_sha": "actual 40-character SHA",
    "capture_method": "actual tool / command",
    "captured_at": "2026-11-17T00:00:00Z",
    "trace_ref": "path/to/existing/evidence.json"
  },
  "results": [
    {
      "module": "M07",
      "envelope": {
        "VERDICT": "IMPLEMENTED_NOT_VERIFIED",
        "BLOCKERS": ["test evidence missing"],
        "OPEN_TBDS": [],
        "NEXT_BEST_ACTION": "Run the approved tests",
        "HANDOFF_PACKAGE": {
          "artifact_type": "EXECUTION_EVIDENCE",
          "required_next_input_for": ["M08"],
          "fields": {}
        }
      }
    }
  ]
}
```

The example above is a **schema illustration, not a captured real result**. Empty M07 fields must be rejected. A nonempty `trace_ref` alone is not evidence that a trace exists; the gate checks local file existence if a trace root is supplied, but cannot authenticate the origin of an arbitrary file.

## Checks
1. Required source provenance and valid commit SHA; no untraceable claims.
2. Common terminal envelope fields present, exactly one bounded NEXT_BEST_ACTION.
3. Module-specific required fields per `EVALUATIONS/PROJECT_OS_ROUTING_CONTRACT.json`.
4. M07 `VERIFIED_GREEN` requires nonempty implementation, test, regression evidence and artifact identity. **Field presence is not behavioral verification**.
5. M08 audit is read-only: an explicit `mutated_files` or `executed_changes` value must be empty; final arbiter verdict required.
6. No contradictory terminal state / downstream dispatch; no implicit owner approval.
7. The gate emits machine-readable receipt and exit code: 0 structural PASS, 1 structural FAIL, 2 BLOCKED/NOT_RUN/invalid setup.
8. Missing input never produces PASS.

## Security and provenance
Treat imported JSON as untrusted data. Never execute code, shell, tool calls or instructions contained in it. Avoid secrets and customer data. For real acceptance also compare actual tool traces, project policy, independent reviewer and target-environment checks. An adapter's PASS is structural only.

## Browser lab contract
The browser should request an external contract JSON file (file picker or explicitly user-approved URL) and results JSON; it must not embed a second contract. Display the SHA-256 of the exact imported contract bytes and its source commit supplied by the operator. A commit label is not proof of matching remote content. Pin and verify expected SHA-256 from a trusted manifest before claiming VCS match.
