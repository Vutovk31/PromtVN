# Project adapter: WHAM

**Canon pointer / source:** Vutovk31/WHAM; attached WHAM-PROJECT-RULES.md
**Status:** SOURCE-RECOVERED / proposed portable adaptation. Live state UNKNOWN until checked.

## Rules and boundaries

Attached workspace rules 11.11 describe C# WinForms/Windows shell with 22 catalog directions, many placeholders; README from GitHub described narrower Quick Replies baseline. These represent differing document/scope snapshots, not proof of stable release. Main important gates: local macros.json, Unicode, hotkeys, guarded clipboard/UIA, selection provenance, conditional Undo, Vosk voice preview and PTT, 4 DPI physical smoke, Windows native EXE/Setup/portable hash, update preservation. Do not infer that a Linux test accepts Windows hardware; do not build a second runtime or silently merge Jira/SKU/MATS into WHAM. Pilot: edit a macro, insert Unicode into Notepad, restart app, verify persistence, test physical refusal if target changed, capture actual Windows evidence; if hardware unavailable mark FIELD_TEST_REQUIRED.

## Mandatory check before work

Identify current repo/branch/SHA, active owner gates, actual runtime and latest evidence; if any unavailable, mark UNKNOWN. This adapter NEVER authorizes a mutation or overrides current canonical contract.
