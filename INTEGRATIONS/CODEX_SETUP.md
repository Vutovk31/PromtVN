# Codex deployment instructions — not an installer

1. Copy the **core** zip contents into a new **private, non-production knowledge repository**, not over a product's existing AGENTS.md.
2. In each product, keep its canonical AGENTS.md as short pointers to the current project contracts and the relevant PromtVN files (when the environment can access them).
3. Do not automatically place all 21 Skills in every coding task context. Load the relevant `SKILL.md` by intent and tool availability.
4. Actual `codex plugin`, CLI capability, subagents, approvals, repository writes and account cost must be checked in the current environment. This file does not install anything.
5. For production PRs require the existing CI, owner gates, provenance and device/browser acceptance, not this bootstrap file.
