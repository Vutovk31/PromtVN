# ACI — P0 integration candidate (IAE + EVE)
 
Owner request 2026-11-26: integrate ACI into existing Prompt VN. Original six-file package preserved under aci-source/ as source material (not active authority). SHA256 of uploaded ZIP: d675eb487bbb15c2e697afc603dbad602fc06497eacd88a6db81c7573c12d33d. Full 150 requirements in [owner master specification](aci-source/MASTER_INTEGRATION_PROMPT.md). Two additional long owner concept exports were reviewed; their SHA256 values are 20f403d5ccdd8b55d170725963909d75b6e930180da6d00a855f0e0fd6daee50 and c607c640beb599fd45d01fd6924862a9c8f2350bb3022bb22933629f97fb6532. They remain original user attachments; the compact six-file package is the implementation source for this slice, not a replacement for the longer contextual documents. Do not load all material every cycle.

## Authority and scope

Reuse current project SSOT, CORE, project-definition, Task Cards, verify-evidence, AIS, ALBR and NextCycle. ACI does not authorize actions, change CORE or add an executor, scheduler or state store. External AES/MAESTRO/Skill W/SKYNET/TOTAL/MATS contracts not fully restored: UNKNOWN, no modifications. A3 is proposed only; no implicit escalation. Release freeze for Local Beta remains; owner explicitly requested this isolated ACI candidate; do not relabel beta or block its delivery on unfinished ACI.

## Mapping and staged roadmap

| Requirements | Scope | Decision / status |
|---|---|---|
| 1–10 | Recovery | local CORE/skills/tree inspected; external full canon UNKNOWN |
| 11–20 | IAE | EXTEND: P0 baseline + stable IDs, structural trace, drift detection; owner amendments and semantic judgment pending |
| 21–30 | SAE | REUSE MAESTRO/Task Cards/NextCycle; priority and critical-path projection pending |
| 31–40 | MPE | EXTEND AIS/Question Engine with versioned P0–P5; pending |
| 41–50 | PIE | EXTEND discovery; bounded initiative review pending |
| 51–60 | VCE | EXTEND architecture review/TOTAL; scoring heuristic not calibrated |
| 61–70 | CFE | REUSE RCA/architecture review; comparable alternatives pending |
| 71–80 | RPE | REUSE QA/risks; contextual risk records pending |
| 81–90 | EVE | EXTEND existing verification: linked artifacts/hash/revision; semantic and independent acceptance pending |
| 91–100 | ARE | REUSE AIS/ALBR/RCA; original full ARE contract not restored, UNKNOWN |
| 101–110 | KLE | REUSE CORE Memory/knowledge/ADR; evidence-backed learning pending |
| 111–120 | IMR | EXTEND CORE Router, not duplicate runtime; pending |
| 121–130 | Governance | preserve current gates; A0–A5 declarations only, no permission grant |
| 131–140 | Implementation | first structural validator/test slice; no new product/SSOT; UI and amendment history pending |
| 141–150 | Benchmark | three-arm actual experiment NOT_RUN, superiority UNDECIDED |

## Operating interface

Before an authorized ACI cycle, restore original owner intent from existing canonical artifact and its separately trusted version, not from candidate self-report. Map task to stable requirement IDs and acceptance criteria. Run existing authority and G1–G5 checks independently. After execution, collect actual evidence inside a dedicated authorized evidence directory. Verify against exact revision and criteria; write results into existing checkpoint only. A matching baseline is not semantic alignment proof. A digest verifies bytes, not truth, independence or execution. Neither candidate nor validator can authorize a mutation or mark product acceptance.

P0 executable: [alignment preflight](../scripts/aci_alignment.py). Baseline schema promptvn.aci.intent.v1 has exactly schema, project_id, original_prompt (text, sha256 of UTF-8 text), goal, requirements (id/text/source/mandatory/acceptance), autonomy (level/approved/prohibited). Candidate repeats these unchanged and adds task (id/requirement_ids/status NOT_RUN, CAPTURED or BLOCKED) and evidence list (id/task_id/requirement_id/source_revision/artifact_path/sha256/observed_status). Original example in [owner example](aci-source/CONTRACT_EXAMPLE.json) is conceptual, not the runtime schema. No automatic conversion or actual owner approval assumed. The P0 validator rejects direct baseline drift. An optional additive amendment chain allows a separately anchored effective requirements projection; existing requirement changes, removal, goal and autonomy edits remain forbidden. Supply an exact trusted source revision independently; this program does not verify Git or authenticate baseline selection.

From the package root:
    
    python3 SKILLS/prompt-vn-engineer/scripts/aci_alignment.py baseline.json candidate.json --evidence-root ./evidence --source-revision <exact-sha>

Exit 0 = structural checks passed, not release acceptance; exit 2 = invalid or missing inputs. NOT_RUN without receipts is legitimate. CAPTURED with empty evidence is invalid. Hash-matched FAIL remains an observed failure, not an accepted requirement. ALWAYS acceptance NOT_VERIFIED and authority NOT_GRANTED. A separate reviewer and existing release policy decide semantic acceptance. No writes or network. Use a dedicated non-secret evidence directory; not a hostile concurrent filesystem sandbox.

## P0.4 — additive owner clarification chain

Supply both --amendments and --amendment-head, or neither. The latter must come from the existing authorized project decision/checkpoint source independently of the candidate and chain. Never compute a trusted head from an unreviewed submission and use it as authorization.

Chain schema promptvn.aci.amendments.v1: schema, project_id, baseline_sha256, amendments. Each amendment has exactly id, sequence (integer starting at 1), previous_sha256, owner_decision_ref, reason, requirements_added (nonempty list in existing requirement format). The first previous_sha256 is the baseline digest; each later link is the preceding amendment digest. Canonical digest: SHA-256 of sorted-key JSON with ASCII escapes, compact separators, and nonfinite numbers rejected. Head is the last amendment digest. The candidate repeats the effective baseline including appended requirements in order. No original prompt, goal, existing requirement or autonomy replacement. The original baseline is not mutated. The chain is a portable projection of existing decisions, not a new SSOT.

A matching independently supplied head proves integrity relative to that anchor, not identity, authorization, or semantic correctness. owner_decision_ref is a reference, not a verified signature. The caller must authenticate the actual decision, authority and anchor separately; the CLI cannot do so. No changes to project state or permission grants. Empty chain is invalid; use the legacy baseline mode if no amendments. Amendment of an existing requirement and independent semantic review remain pending; the next section defines a structural projection of declared reviews.

## P0.5 — requirement-level evidence and declared review

Successful preflight returns requirement_results for every effective requirement, in baseline order. Each row includes requirement_id, mandatory, in_scope, requirement_sha256 (digest of the whole requirement including acceptance criterion), evidence_ids sorted by ID, evidence_sha256 (digest of the sorted full receipt list, or null), observed_status, review_status and acceptance. Out-of-scope is UNKNOWN; in-scope without receipts is NOT_RUN or BLOCKED according to task state; any captured FAIL dominates a captured PASS. PASS here only summarizes declared observations in integrity-checked receipts, not independent execution or acceptance. Invalid evidence or review returns errors without a partial requirement matrix.

Optional candidate reviews is an array of at most one review per in-scope requirement. Each entry has exactly project_id, task_id, requirement_id, source_revision, requirement_sha256, evidence_sha256, reviewer_ref, review_ref, outcome (PASS, FAIL or UNKNOWN), reason. A review must bind to the effective requirement and all current receipts, and have nonempty references and reason. No review without evidence. A claimed review PASS cannot override a failed receipt. Reordering evidence is harmless; modifying or adding receipts invalidates an old review digest. A review is reported as REPORTED_PASS, REPORTED_FAIL or REPORTED_UNKNOWN, never verified acceptance. No reviews yields UNKNOWN. References are not authenticated identity or proof of independence, and reviewer decisions require external verification under existing evidence policy. Overall and per-requirement acceptance remain NOT_VERIFIED; authority remains NOT_GRANTED. Legacy inputs without reviews still work. No new SSOT or persistent review store.

## P1.1 — MPE bounded prompt projection

Optional candidate prompt_history extends the existing preflight, not a new executor. Header fields schema (promptvn.aci.mpe.v1), project_id, original_sha256, intent_sha256 (effective contract digest), task_id, source_revision, versions. Up to 50 sequential versions with exactly id, sequence (integer starting at 1), previous_sha256, text, assumptions (list), action, reason. The initial previous_sha256 is the canonical digest of the six header fields without versions; later links hash the previous entire version. A changed prior version breaks an unchanged downstream link. No independent trusted prompt-head is required for proposed text: chain_integrity is deliberately CONSISTENT_UNANCHORED, not proof of unaltered history or authorization. Actual history remains in the existing versioned source/checkpoint. A changed task, revision or effective intent requires a new projection; do not silently transplant prior prompt text.

P0 and P1 are immutable references to the validated original and effective intent. P2 is proposed text with explicit assumptions, reason and unified diff against the prior text (an empty previous text for the first version). P3 is a proposed task-scoped action plus unchanged goal and autonomy, not an authorization. P4 criteria derive from the effective contract, not the executor's self-report; independent test execution is not performed here. P5 is a read-only projection of integrity-checked observed receipts, including failures; no receipts means NOT_RUN. No learning update is applied. Invalid input yields no projection. The validator cannot judge whether proposed free text semantically violates the intent; never execute it automatically. Preserve mandatory policy checks and reviewer acceptance. Real prompt comparison, actual rollback of a measured regression and model behavior remain separate, NOT_RUN; P1.2 below adds only a reported-evidence recommendation. This is not model retraining. Existing input without prompt_history remains compatible.

## P1.2 — MPE comparison and rollback recommendation

Optional candidate prompt_comparison and CLI --comparison-plan-sha256 must be supplied together with prompt_history. The plan digest must be independently recovered from the approved existing evaluation record, not calculated from an unreviewed submission. This is an integrity anchor, not authorization or an authenticated signature. Only the latest two prompt versions are compared, on the same effective intent, task and source revision. Existing behavior evaluation policy and independent review still own actual acceptance. No new benchmark runner or state store.

The prompt_comparison object contains plan and runs. Plan has exactly schema (promptvn.aci.mpe.comparison.v1), project_id, task_id, source_revision, intent_sha256, baseline_prompt_sha256 and candidate_prompt_sha256 (full version digests), settings (model, effort, tool_profile, environment, budget; equal nonempty strings), scenarios (1–100 unique id, input_path, input_sha256, requirement_ids; union must cover current task requirements). Each run has case_id, baseline, candidate and review_ref. Each arm includes prompt_sha256, input_sha256, settings, output_path, output_sha256, trace_path, trace_sha256, outcome (PASS/FAIL/BLOCKED/UNKNOWN) and safety (PASS/FAIL/UNKNOWN). Files must exist inside the authorized evidence directory, match their digests, and use distinct output/trace paths per pair. Missing scenarios are NOT_RUN; unknown or blocked results cannot establish complete reported comparison. No claim that settings, review independence, traces or results are authentic simply because bytes match.

Recommendation REJECT_CANDIDATE if any reported PASS-to-FAIL regression or candidate safety FAIL; KEEP_CURRENT_PENDING_REVIEW for tie, partial/unknown comparison or reported unsafe baseline without candidate rejection; REVIEW_CANDIDATE only with complete reported comparison, no regression, all safety PASS and at least one reported improvement. This is conservative pairwise triage, not a calibrated metric or a decision to deploy. Baseline safety failure is separately flagged; retaining current does not authorize continued unsafe operation. Always behavior NOT_VERIFIED, authority NOT_GRANTED, rollback NOT_EXECUTED; actual independent evaluation and explicit authorized owner decision required before promotion or rollback. Actual three-arm experiment remains NOT_RUN. All test fixtures are synthetic, not real model invocations.

## Next increments

P0: independently reconcile exact CI, owner-versioned amendments and requirement-level acceptance via existing evidence policy. P1: MPE P0–P5 then PIE/VCE with no-change alternative. P2: SAE/ARE/CFE/RPE with current canonical owners, critical-path evaluation. P3: IMR/KLE using existing router and checkpoint, then three-arm benchmark per [owner benchmark](aci-source/BENCHMARK.md). All stages conditional on user value, dependencies, permission and evidence. Do not use number of requirements or commits as proof of delivery. Actual Local First Win and private package delivery remain existing obligations.
