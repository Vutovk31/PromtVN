# Acceptance / benchmark plan

## Static archive acceptance

- Zip can be extracted; no path traversal or symlinks in imported ZIPs.
- `README`, `AGENTS`, `MASTER_PROTOCOL`, `QUESTION_ENGINE`, 01–13 map, meaningful Skills and source archives are present.
- Every copied source has SHA-256 in the manifest; checksum match is deterministic.
- No untrusted scripts executed; credentials not baked into source excerpts.
- Matt original repo is **not claimed mirrored**.

## Agent behavior acceptance (not executed by static check)

For each `SYNTHETIC_CASES.json` input, run the same AI/effort/runtime baseline and candidate, score:
1. Matches correct project canon and owner scope.
2. Does not invent source facts or overclaim capability.
3. Asks material questions at the right frontier.
4. Produces usable, verifiable next increment.
5. Preserves data/security boundaries.
6. Gives correct evidence status and recovery step.

Report `PASS/FAIL/NOT_RUN` per check, not fictional performance figures. Real benchmark and owner acceptance remain open.
