# Codex deployment instructions — not an installer

1. Copy the **core** zip contents into a new **private, non-production knowledge repository**, not over a product's existing AGENTS.md.
2. In each product, keep its canonical AGENTS.md as short pointers to the current project contracts and the relevant PromtVN files (when the environment can access them).
3. Do not automatically place all 21 Skills in every coding task context. Load the relevant `SKILL.md` by intent and tool availability.
4. Actual `codex plugin`, CLI capability, subagents, approvals, repository writes and account cost must be checked in the current environment. This file does not install anything.
5. For production PRs require the existing CI, owner gates, provenance and device/browser acceptance, not this bootstrap file.

## GS01 local MCP smoke candidate

This optional binding exposes the existing Prompt VN guides and ACI evidence check over stdio. It has no scheduler, worker, write tool, network listener or authority to accept a project. Only use a trusted checkout. The content check cannot establish trust in the Python code being run.

With Python 3.12 and the Python MCP SDK 1.29.0 already available, run `python3 -IB tests/smoke_mcp.py` from the repository root. The test exercises the existing synthetic ACI fixture over a local client/server connection. It checks five resources, an unknown tool, a clean restart, mismatched pins, missing and changed evidence, observed failure, path confinement, scope drift and stale revisions. The SDK CLI and optional CLI dependencies are unnecessary.

For an explicitly selected case, set the local MCP client command to the absolute Python executable. Use arguments `-IB`, the absolute path of `INTEGRATIONS/prompt_vn_mcp.py`, and the absolute path of an operator-controlled JSON profile. Use a dedicated private directory for each case. Put the following files under that directory.

- `profile.json` contains `manifest_sha256` from the trusted portable ZIP's `portable-manifest.json` bytes, `baseline_sha256` from the original ACI baseline file and `source_revision` from the reviewed source (40 or 64 lowercase hex characters).
- `case/base.json` is the original `promptvn.aci.intent.v1` baseline. Keep the profile and baseline independent of the candidate producer.
- `case/candidate.json` uses the existing ACI candidate schema. Evidence paths are relative to `case/`. Use immutable snapshots during a session. Restart to change the pins or case.

Call `verify_checkpoint` with `{}`. The tool reads from disk each time. Check `report.errors`, per-requirement observed status, evidence integrity, uncovered requirements, authority and acceptance separately. File hashes alone cannot authenticate a producer or establish field success. The adapter does not execute returned content. There is no hostile concurrent writer protection. Keep credentials and unrelated files outside the case. No automatic host registration occurs.

For the local GS01 consolidation, build the original package using the repository builder, unpack into a new private directory, replace only the unpacked `CORE/MASTER_PROTOCOL.md` with blob `d7122b1fb8918dcc070d1ee1be3cec8dd70dad61` from main commit `939629d67eb493528b99c784469146e37956baf5`, then use the same builder with `build OUTPUT --root DIRECTORY` and `verify OUTPUT`. Unpack that verified output into a fresh folder and copy the adapter and smoke script under their same relative paths there. Keep the original engineering router. The separate Studio inventory pins its own source and stays unchanged.
