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

P0 executable: [alignment preflight](../scripts/aci_alignment.py). Baseline schema promptvn.aci.intent.v1 has exactly schema, project_id, original_prompt (text, sha256 of UTF-8 text), goal, requirements (id/text/source/mandatory/acceptance), autonomy (level/approved/prohibited). Candidate repeats these unchanged and adds task (id/requirement_ids/status NOT_RUN, CAPTURED or BLOCKED) and evidence list (id/task_id/requirement_id/source_revision/artifact_path/sha256/observed_status). Original example in [owner example](aci-source/CONTRACT_EXAMPLE.json) is conceptual, not the runtime schema. No automatic conversion or actual owner approval assumed. The current P0 fails closed on any baseline delta: owner-authorized amendments are a later versioned workflow. Supply an exact trusted source revision independently; this program does not verify Git or authenticate baseline selection.

From the package root:
    
    python3 SKILLS/prompt-vn-engineer/scripts/aci_alignment.py baseline.json candidate.json --evidence-root ./evidence --source-revision <exact-sha>

Exit 0 = structural checks passed, not release acceptance; exit 2 = invalid or missing inputs. NOT_RUN without receipts is legitimate. CAPTURED with empty evidence is invalid. Hash-matched FAIL remains an observed failure, not an accepted requirement. ALWAYS acceptance NOT_VERIFIED and authority NOT_GRANTED. A separate reviewer and existing release policy decide semantic acceptance. No writes or network. Use a dedicated non-secret evidence directory; not a hostile concurrent filesystem sandbox.

## Next increments

P0: independently reconcile exact CI, owner-versioned amendments and requirement-level acceptance via existing evidence policy. P1: MPE P0–P5 then PIE/VCE with no-change alternative. P2: SAE/ARE/CFE/RPE with current canonical owners, critical-path evaluation. P3: IMR/KLE using existing router and checkpoint, then three-arm benchmark per [owner benchmark](aci-source/BENCHMARK.md). All stages conditional on user value, dependencies, permission and evidence. Do not use number of requirements or commits as proof of delivery. Actual Local First Win and private package delivery remain existing obligations.
