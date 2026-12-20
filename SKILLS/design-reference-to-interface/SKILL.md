---
name: design-reference-to-interface
description: Turn user-provided design references, indexed videos, screenshots and Google AI Studio UI practices into original, testable web interface specifications, reversible implementation plans and evidence-backed QA. Use for CD/design tasks; do not use for unrelated development.
---
# Design Reference → Interface (CD)

**Authority:** this is a specialist operating procedure subordinate to `CORE/MASTER_PROTOCOL.md`, `CORE/ROUTER.md`, `CORE/AUTHORITY_AND_SSOT.md`, product DESIGN/ADR and owner gates. It is NOT a second design canon, scheduler, runtime or SSOT.

## Trigger and inputs
Trigger for a user-provided website/TikTok/video/image reference, a cinematic or interactive UI request, design-system improvement, or a UI quality review. Inputs: target project/repo/branch, current UI and functional contract, source URL or asset, design constraints, target devices, available tools, performance budget and permissions.

## Source priority
1. Direct user-supplied video/image with inspectable frames, metadata and permission.
2. Original public page/video actually inspected.
3. Indexed caption, mirror or third-party report, clearly labeled secondary.
4. Proposed adaptation, never mislabeled as source observation.
Consult only relevant records in `../../KNOWLEDGE_SOURCES/DESIGN_PATTERN_LIBRARY_v1.md`, `../../KNOWLEDGE_SOURCES/WEBLOVED_DESIGN_REFERENCES.md`, `../../KNOWLEDGE_SOURCES/WEBFORGE_DESIGN_REFERENCES.md`, and `../prompt-vn-engineer/references/google-ai-studio-ui-design.md`.

## Operating procedure
1. **RESTORE:** inspect existing design tokens, code, user journey, baseline screenshots, project policy, functional states, tests and permissions. Missing artifacts = NOT_VERIFIED.
2. **EXTRACT:** record source ID/URL, evidence level, observed layout, typography, composition, colors, depth, motion triggers, state changes and unknowns. If source is only a caption, do not invent its frames.
3. **DEDUPE:** compare against the existing CD library and project design system. Reuse an existing pattern; propose a new entry only for a genuinely new interaction contract.
4. **SELECT:** choose at most 2–3 patterns with clear user value. Present a restrained alternative and complexity/performance/accessibility trade-offs.
5. **SPEC:** create a pattern card using the contract below. Specify DOM semantics, responsive layout, interaction state machine, keyboard/touch, reduced motion, errors, asset rights, test cases and fallback.
6. **IMPLEMENT:** only when authorized; change the smallest reversible vertical slice in the existing stack. Never import original video code/media without license/permission.
7. **VERIFY:** run actual lint/unit/browser tests when available; desktop and narrow mobile, iPhone Safari when accessible, keyboard, focus, reduced motion, no horizontal overflow, error/loading/empty states, no dead actions, measurable perf where tools permit.
8. **RECORD:** add source/provenance, exact code SHA, observed test output, screenshots if obtained, accepted/rejected design decisions and rollback to the existing project checkpoint. Mark NOT_RUN if not executed.

Use the reusable prompts in [PROMPT_TEMPLATES.md](references/PROMPT_TEMPLATES.md) when preparing a spec or QA plan.

## Pattern card contract
- `id`, `title`, `reference_urls`, `evidence_level` (DIRECT / PRIMARY / SECONDARY / PROPOSED)
- `observed` vs `proposed` (separate lists), `duplicate_of`, `target_user_job`
- `layout`, `tokens`, `motion`, `states`, `inputs`, `outputs`
- `keyboard`, `touch`, `reduced_motion`, `mobile_fallback`, `no_js_fallback`
- `stack_choice`, `asset_rights`, `performance_budget`, `acceptance_tests`, `rollback`
- `source_review_status`, `implementation_status`, `test_evidence`

## Acceptance policy
Do not call a pattern implemented until code exists at a verified SHA. Do not call it browser-tested without recorded browser execution. Do not call it source-faithful if only captions/mirrors were inspected. Google AI Studio product-specific tools are not assumed installed. Never modify `main`, deploy, install unapproved dependencies, or start a scheduler based on this skill.

## Output
A concise decision memo, selected pattern IDs, one implementation-ready spec, test matrix with PASS/FAIL/NOT_RUN/BLOCKED, and next owner-gated action. Keep source archive separate from runtime context; retrieve on demand.
