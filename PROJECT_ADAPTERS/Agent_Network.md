# Project adapter: Agent_Network

**Canon pointer / source:** Agent-Network-Functional-Guide.md, 11.11.2026
**Status:** SOURCE-RECOVERED / proposed portable adaptation. Live state UNKNOWN until checked.

## Rules and boundaries

Guide describes local React/Vite + Node application orchestrating bounded missions via Codex CLI with Astra and specialist profiles. One active mission, parallel tasks within it; SSE/events, local auth, artifact files, user-defined roles. This is a description of local code, not a new live smoke. Integration with MATS/MEDS remains a *proposed* adapter, not proven. PromtVN may reuse role definitions and dependency concepts, but must not silently dispatch missions or claim plugin access inherited from ChatGPT. Pilot: simulated DAG and handoff with no Codex calls, then permitted local smoke in an authorized environment.

## Mandatory check before work

Identify current repo/branch/SHA, active owner gates, actual runtime and latest evidence; if any unavailable, mark UNKNOWN. This adapter NEVER authorizes a mutation or overrides current canonical contract.
