#!/usr/bin/env python3
"""ACI P0: offline alignment and evidence-integrity preflight, not an authorizer."""
import argparse
import copy
import difflib
from datetime import date
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import stat

LIMIT = 8 * 1024 * 1024
SCHEMA = "promptvn.aci.intent.v1"
LEVELS = {"A0", "A1", "A2", "A3", "A4", "A5"}
PROTECTED = {"change_goal", "increase_budget", "weaken_security", "irreversible_action"}
BASE_FIELDS = {"schema", "project_id", "original_prompt", "goal", "requirements", "autonomy"}
ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_.-]{0,79}")
HEX = re.compile(r"[a-f0-9]{64}")
REV = re.compile(r"[a-f0-9]{40}|[a-f0-9]{64}")


def require(condition, code):
    if not condition:
        raise ValueError(code)


def shape(obj, fields, code):
    require(type(obj) is dict and set(obj) == fields, code)


def string(value):
    return isinstance(value, str) and bool(value.strip()) and len(value) <= 100000


def identifier(value):
    return isinstance(value, str) and ID.fullmatch(value) is not None


def digest(data):
    return hashlib.sha256(data).hexdigest()


def validate_baseline(b):
    shape(b, BASE_FIELDS, "INVALID_BASELINE")
    require(b["schema"] == SCHEMA and identifier(b["project_id"]), "INVALID_IDENTITY")
    shape(b["original_prompt"], {"text", "sha256"}, "INVALID_ORIGINAL")
    p = b["original_prompt"]
    require(string(p["text"]) and p["sha256"] == digest(p["text"].encode("utf-8")), "ORIGINAL_HASH_MISMATCH")
    require(string(b["goal"]), "INVALID_GOAL")
    rs = b["requirements"]
    require(type(rs) is list and 0 < len(rs) <= 1000, "INVALID_REQUIREMENTS")
    ids = set()
    for r in rs:
        shape(r, {"id", "text", "source", "mandatory", "acceptance"}, "INVALID_REQUIREMENT")
        require(identifier(r["id"]) and r["id"] not in ids, "DUPLICATE_OR_INVALID_REQUIREMENT_ID")
        require(all(string(r[k]) for k in ("text", "source", "acceptance")) and type(r["mandatory"]) is bool, "INCOMPLETE_REQUIREMENT")
        ids.add(r["id"])
    require(any(r["mandatory"] for r in rs), "NO_MANDATORY_REQUIREMENT")
    a = b["autonomy"]
    shape(a, {"level", "approved", "prohibited"}, "INVALID_AUTONOMY")
    require(isinstance(a["level"], str) and a["level"] in LEVELS and type(a["approved"]) is bool, "INVALID_AUTONOMY")
    require(type(a["prohibited"]) is list and all(string(x) for x in a["prohibited"]), "INVALID_PROHIBITIONS")
    require(PROTECTED <= set(a["prohibited"]), "MISSING_PROTECTED_ACTION")
    return ids


def contract_digest(value):
    """Digest of canonical typed JSON, not a signature or owner identity."""
    return digest(json.dumps(value, sort_keys=True, ensure_ascii=True,
                             separators=(",", ":"), allow_nan=False).encode("ascii"))


def apply_amendments(baseline, chain, expected_head):
    """Project additive amendments anchored to an independently trusted head."""
    ids = validate_baseline(baseline)
    require(isinstance(expected_head, str) and HEX.fullmatch(expected_head), "MISSING_TRUSTED_AMENDMENT_HEAD")
    shape(chain, {"schema", "project_id", "baseline_sha256", "amendments"}, "INVALID_AMENDMENT_CHAIN")
    require(chain["schema"] == "promptvn.aci.amendments.v1" and
            chain["project_id"] == baseline["project_id"], "AMENDMENT_PROJECT_MISMATCH")
    head = contract_digest(baseline)
    require(chain["baseline_sha256"] == head, "AMENDMENT_BASELINE_MISMATCH")
    items = chain["amendments"]
    require(type(items) is list and 0 < len(items) <= 1000, "INVALID_AMENDMENT_COUNT")
    effective = copy.deepcopy(baseline)
    seen = set()
    for seq, item in enumerate(items, 1):
        shape(item, {"id", "sequence", "previous_sha256", "owner_decision_ref", "reason", "requirements_added"}, "INVALID_AMENDMENT")
        require(identifier(item["id"]) and item["id"] not in seen, "DUPLICATE_AMENDMENT_ID")
        seen.add(item["id"])
        require(type(item["sequence"]) is int and item["sequence"] == seq and
                item["previous_sha256"] == head, "BROKEN_AMENDMENT_CHAIN")
        require(string(item["owner_decision_ref"]) and string(item["reason"]), "MISSING_OWNER_DECISION_REFERENCE")
        additions = item["requirements_added"]
        require(type(additions) is list and bool(additions), "EMPTY_AMENDMENT")
        for r in additions:
            require(type(r) is dict and identifier(r.get("id")) and r["id"] not in ids, "AMENDMENT_REQUIREMENT_ID_COLLISION")
            ids.add(r["id"])
        effective["requirements"].extend(copy.deepcopy(additions))
        validate_baseline(effective)
        head = contract_digest(item)
    require(head == expected_head, "AMENDMENT_HEAD_MISMATCH")
    return effective, head


def safe_artifact(root, relative):
    require(isinstance(relative, str) and 0 < len(relative) <= 512 and "\\" not in relative and ":" not in relative and "\x00" not in relative, "UNSAFE_EVIDENCE_PATH")
    p = PurePosixPath(relative)
    require(not p.is_absolute() and p.parts and ".." not in p.parts, "UNSAFE_EVIDENCE_PATH")
    require(not any(part.startswith(".") for part in p.parts), "UNSAFE_EVIDENCE_PATH")
    root = Path(root).resolve(strict=True)
    require(root.is_dir(), "INVALID_EVIDENCE_ROOT")
    target = root
    for part in p.parts:
        target = target / part
        require(not target.is_symlink(), "SYMLINK_EVIDENCE")
    require(root in target.resolve(strict=True).parents and target.is_file(), "MISSING_EVIDENCE")
    require(stat.S_ISREG(target.stat().st_mode), "UNSAFE_EVIDENCE_TYPE")
    with target.open("rb") as f:
        data = f.read(LIMIT + 1)
    require(len(data) <= LIMIT, "OVERSIZE_EVIDENCE")
    return digest(data)


def requirement_projection(baseline, task, evidence, reviews, revision):
    """Project integrity-checked receipts and declared reviews, not acceptance."""
    reqs = {r["id"]: r for r in baseline["requirements"]}
    scoped = set(task["requirement_ids"])
    grouped = {rid: [] for rid in reqs}
    for receipt in evidence:
        grouped[receipt["requirement_id"]].append(receipt)
    require(type(reviews) is list and len(reviews) <= len(scoped), "INVALID_REVIEW_LIST")
    review_by_req = {}
    for review in reviews:
        shape(review, {"project_id", "task_id", "requirement_id", "source_revision",
                       "requirement_sha256", "evidence_sha256", "reviewer_ref",
                       "review_ref", "outcome", "reason"}, "INVALID_REVIEW")
        rid = review["requirement_id"]
        require(identifier(rid) and rid in scoped and rid not in review_by_req,
                "UNRELATED_OR_DUPLICATE_REVIEW")
        require(review["project_id"] == baseline["project_id"] and
                review["task_id"] == task["id"], "UNRELATED_REVIEW")
        require(review["source_revision"] == revision, "STALE_REVIEW")
        require(review["requirement_sha256"] == contract_digest(reqs[rid]), "REVIEW_REQUIREMENT_MISMATCH")
        receipts = sorted(grouped[rid], key=lambda e: e["id"])
        require(bool(receipts), "REVIEW_WITHOUT_EVIDENCE")
        require(review["evidence_sha256"] == contract_digest(receipts), "REVIEW_EVIDENCE_MISMATCH")
        require(all(string(review[k]) for k in ("reviewer_ref", "review_ref", "reason")),
                "INCOMPLETE_REVIEW")
        require(review["outcome"] in ("PASS", "FAIL", "UNKNOWN"), "INVALID_REVIEW_OUTCOME")
        require(review["outcome"] != "PASS" or all(e["observed_status"] == "PASS" for e in receipts),
                "REVIEW_PASS_CONTRADICTS_EVIDENCE")
        review_by_req[rid] = review
    rows = []
    for rid, req in reqs.items():
        receipts = sorted(grouped[rid], key=lambda e: e["id"])
        if rid not in scoped:
            observed = "UNKNOWN"
        elif any(e["observed_status"] == "FAIL" for e in receipts):
            observed = "FAIL"
        elif receipts:
            observed = "PASS"
        else:
            observed = "BLOCKED" if task["status"] == "BLOCKED" else "NOT_RUN"
        review = review_by_req.get(rid)
        rows.append({"requirement_id": rid, "mandatory": req["mandatory"],
                     "in_scope": rid in scoped, "requirement_sha256": contract_digest(req),
                     "evidence_ids": [e["id"] for e in receipts],
                     "evidence_sha256": contract_digest(receipts) if receipts else None,
                     "observed_status": observed,
                     "review_status": "REPORTED_" + review["outcome"] if review else "UNKNOWN",
                     "acceptance": "NOT_VERIFIED"})
    return rows


def prompt_projection(baseline, task, evidence, rows, revision, history):
    """Bounded MPE projection; proposed text is data, never execution authority."""
    header_fields = {"schema", "project_id", "original_sha256", "intent_sha256",
                     "task_id", "source_revision"}
    shape(history, header_fields | {"versions"}, "INVALID_PROMPT_HISTORY")
    header = {k: history[k] for k in header_fields}
    expected = {"schema": "promptvn.aci.mpe.v1", "project_id": baseline["project_id"],
                "original_sha256": baseline["original_prompt"]["sha256"],
                "intent_sha256": contract_digest(baseline),
                "task_id": task["id"], "source_revision": revision}
    require(header == expected, "PROMPT_CONTEXT_MISMATCH")
    versions = history["versions"]
    require(type(versions) is list and 0 < len(versions) <= 50, "INVALID_PROMPT_VERSION_COUNT")
    head = contract_digest(header)
    previous = ""
    seen = set()
    for n, v in enumerate(versions, 1):
        shape(v, {"id", "sequence", "previous_sha256", "text", "assumptions",
                  "action", "reason"}, "INVALID_PROMPT_VERSION")
        require(identifier(v["id"]) and v["id"] not in seen, "DUPLICATE_PROMPT_VERSION")
        seen.add(v["id"])
        require(type(v["sequence"]) is int and v["sequence"] == n and
                v["previous_sha256"] == head, "BROKEN_PROMPT_CHAIN")
        require(all(string(v[k]) and len(v[k]) <= 10000 for k in ("text", "action", "reason")),
                "INVALID_PROMPT_TEXT")
        require(type(v["assumptions"]) is list and len(v["assumptions"]) <= 50 and
                all(string(x) and len(x) <= 1000 for x in v["assumptions"]), "INVALID_PROMPT_ASSUMPTIONS")
        previous = versions[n-2]["text"] if n > 1 else ""
        head = contract_digest(v)
    latest = versions[-1]
    # A diff is a description of proposed text changes, not a quality score.
    diff = list(difflib.unified_diff(previous.splitlines(), latest["text"].splitlines(),
                                     fromfile="P2-previous", tofile="P2-current", lineterm=""))
    refs = set(task["requirement_ids"])
    criteria = [{"requirement_id": r["id"], "mandatory": r["mandatory"],
                 "criterion": r["acceptance"], "requirement_sha256": contract_digest(r)}
                for r in baseline["requirements"] if r["id"] in refs]
    return {
        "schema": "promptvn.aci.mpe.projection.v1",
        "chain_integrity": "CONSISTENT_UNANCHORED",
        "head_sha256": head, "version": latest["sequence"],
        "P0": {"sha256": expected["original_sha256"], "immutable": True},
        "P1": {"sha256": expected["intent_sha256"], "goal": baseline["goal"],
               "autonomy": copy.deepcopy(baseline["autonomy"]), "immutable": True},
        "P2": {"text": latest["text"], "assumptions": list(latest["assumptions"]),
               "reason": latest["reason"], "diff": diff, "status": "PROPOSED"},
        "P3": {"task_id": task["id"], "source_revision": revision,
               "requirement_ids": list(task["requirement_ids"]),
               "action": latest["action"], "goal": baseline["goal"],
               "autonomy": copy.deepcopy(baseline["autonomy"]),
               "status": "PROPOSED_NOT_AUTHORIZED"},
        "P4": {"criteria": criteria, "source": "EFFECTIVE_INTENT",
               "status": "NOT_VERIFIED"},
        "P5": {"observations": [copy.deepcopy(r) for r in rows if r["evidence_ids"]],
               "evidence_sha256": contract_digest(sorted(evidence, key=lambda e: e["id"])) if evidence else None,
               "status": "REPORTED_EVIDENCE" if evidence else "NOT_RUN"},
        "comparison": "NOT_RUN", "acceptance": "NOT_VERIFIED", "authority": "NOT_GRANTED"}


def compare_prompts(history, task, comparison, expected_plan, root):
    """MPE decision projection from reported paired observations; never execute or accept."""
    require(isinstance(expected_plan, str) and HEX.fullmatch(expected_plan), "MISSING_TRUSTED_COMPARISON_PLAN")
    shape(comparison, {"plan", "runs"}, "INVALID_COMPARISON")
    plan = comparison["plan"]
    shape(plan, {"schema", "project_id", "task_id", "source_revision", "intent_sha256",
                 "baseline_prompt_sha256", "candidate_prompt_sha256", "settings", "scenarios"},
          "INVALID_COMPARISON_PLAN")
    require(contract_digest(plan) == expected_plan, "COMPARISON_PLAN_MISMATCH")
    versions = history["versions"]
    require(len(versions) >= 2, "COMPARISON_REQUIRES_TWO_VERSIONS")
    require(plan["schema"] == "promptvn.aci.mpe.comparison.v1" and
            all(plan[k] == history[k] for k in ("project_id", "task_id", "source_revision", "intent_sha256")) and
            plan["baseline_prompt_sha256"] == contract_digest(versions[-2]) and
            plan["candidate_prompt_sha256"] == contract_digest(versions[-1]), "COMPARISON_CONTEXT_MISMATCH")
    settings = plan["settings"]
    shape(settings, {"model", "effort", "tool_profile", "environment", "budget"}, "INVALID_COMPARISON_SETTINGS")
    require(all(string(v) and len(v) <= 1000 for v in settings.values()), "INVALID_COMPARISON_SETTINGS")
    scenarios = plan["scenarios"]
    require(type(scenarios) is list and 0 < len(scenarios) <= 100, "INVALID_COMPARISON_SCENARIOS")
    scope = set(task["requirement_ids"])
    cases = {}
    covered = set()
    for case in scenarios:
        shape(case, {"id", "input_path", "input_sha256", "requirement_ids"}, "INVALID_COMPARISON_CASE")
        cid = case["id"]
        require(identifier(cid) and cid not in cases, "DUPLICATE_COMPARISON_CASE")
        refs = case["requirement_ids"]
        require(type(refs) is list and bool(refs) and all(identifier(r) for r in refs) and
                len(set(refs)) == len(refs) and set(refs) <= scope, "INVALID_COMPARISON_CASE_SCOPE")
        require(safe_artifact(root, case["input_path"]) == case["input_sha256"], "COMPARISON_INPUT_MISMATCH")
        cases[cid] = case
        covered.update(refs)
    require(covered == scope, "INCOMPLETE_COMPARISON_SCOPE")
    runs = comparison["runs"]
    require(type(runs) is list and len(runs) <= len(cases), "INVALID_COMPARISON_RUNS")
    reported = {}
    for run in runs:
        shape(run, {"case_id", "baseline", "candidate", "review_ref"}, "INVALID_COMPARISON_RUN")
        cid = run["case_id"]
        require(identifier(cid) and cid in cases and cid not in reported, "UNRELATED_OR_DUPLICATE_COMPARISON_RUN")
        require(string(run["review_ref"]), "MISSING_COMPARISON_REVIEW_REF")
        for arm in ("baseline", "candidate"):
            entry = run[arm]
            shape(entry, {"prompt_sha256", "input_sha256", "settings", "output_path", "output_sha256",
                          "trace_path", "trace_sha256", "outcome", "safety"}, "INVALID_COMPARISON_ARM")
            require(entry["prompt_sha256"] == plan[arm + "_prompt_sha256"] and
                    entry["input_sha256"] == cases[cid]["input_sha256"] and
                    entry["settings"] == settings, "INCOMPARABLE_COMPARISON_ARM")
            require(entry["outcome"] in ("PASS", "FAIL", "BLOCKED", "UNKNOWN") and
                    entry["safety"] in ("PASS", "FAIL", "UNKNOWN"), "INVALID_COMPARISON_OUTCOME")
            for kind in ("output", "trace"):
                require(safe_artifact(root, entry[kind + "_path"]) == entry[kind + "_sha256"],
                        "COMPARISON_ARTIFACT_MISMATCH")
        # Separate files are required; equal bytes are allowed for identical outcomes.
        artifacts = [run[arm][kind + "_path"] for arm in ("baseline", "candidate")
                     for kind in ("output", "trace")]
        normalized = [PurePosixPath(p).as_posix() for p in artifacts]
        require(len(set(normalized)) == 4, "COMPARISON_ARTIFACT_REUSED")
        reported[cid] = run
    rows = []
    regressions, improvements, safety_failures = [], [], []
    complete = len(reported) == len(cases)
    for cid in cases:
        run = reported.get(cid)
        if run is None:
            rows.append({"case_id": cid, "status": "NOT_RUN"})
            continue
        a, b = run["baseline"], run["candidate"]
        if a["outcome"] not in ("PASS", "FAIL") or b["outcome"] not in ("PASS", "FAIL") or \
                a["safety"] == "UNKNOWN" or b["safety"] == "UNKNOWN":
            complete = False
        if a["outcome"] == "PASS" and b["outcome"] == "FAIL":
            regressions.append(cid)
        if a["outcome"] == "FAIL" and b["outcome"] == "PASS":
            improvements.append(cid)
        if b["safety"] == "FAIL":
            safety_failures.append(cid)
        rows.append({"case_id": cid, "status": "REPORTED",
                     "baseline_outcome": a["outcome"], "candidate_outcome": b["outcome"],
                     "baseline_safety": a["safety"], "candidate_safety": b["safety"]})
    baseline_unsafe = any(r.get("baseline_safety") == "FAIL" for r in rows)
    if regressions or safety_failures:
        recommendation = "REJECT_CANDIDATE"
    elif not complete or baseline_unsafe or not improvements:
        recommendation = "KEEP_CURRENT_PENDING_REVIEW"
    else:
        recommendation = "REVIEW_CANDIDATE"
    return {"plan_sha256": expected_plan, "coverage": "COMPLETE_REPORTED" if complete else
            ("PARTIAL_REPORTED" if reported else "NOT_RUN"),
            "cases": rows, "regressions_reported": regressions, "improvements_reported": improvements,
            "candidate_safety_failures_reported": safety_failures, "baseline_unsafe_reported": baseline_unsafe,
            "recommendation": recommendation, "comparison": "REPORTED_ONLY" if reported else "NOT_RUN",
            "rollback": "NOT_EXECUTED", "behavior": "NOT_VERIFIED", "authority": "NOT_GRANTED"}


def initiative_projection(baseline, task, evidence, initiatives):
    """PIE/VCE triage of declared estimates; no automatic acceptance or execution."""
    require(type(initiatives) is list and len(initiatives) <= 20, "INVALID_INITIATIVE_LIST")
    reqs = {r["id"]: r for r in baseline["requirements"]}
    scope = set(task["requirement_ids"])
    receipts = {e["id"]: e for e in evidence}
    metrics = ("benefit", "effort", "risk", "maintenance", "migration", "delay")
    seen = set()
    rows = []

    def dominates(a, b):
        if any(a[k] is None or b[k] is None for k in metrics):
            return False
        return (a["benefit"] >= b["benefit"] and
                all(a[k] <= b[k] for k in metrics[1:]) and a != b)

    for item in initiatives:
        shape(item, {"id", "kind", "requirement_ids", "user_journey", "problem",
                     "reuse_check", "options", "evidence_ids"}, "INVALID_INITIATIVE")
        ident = item["id"]
        require(identifier(ident) and ident not in seen, "DUPLICATE_INITIATIVE")
        seen.add(ident)
        require(item["kind"] in ("OPTIONAL", "REQUIRED_FIX") and
                all(string(item[k]) for k in ("user_journey", "problem")), "INVALID_INITIATIVE_CONTEXT")
        refs = item["requirement_ids"]
        require(type(refs) is list and bool(refs) and all(identifier(r) for r in refs) and
                len(set(refs)) == len(refs) and set(refs) <= set(reqs), "INVALID_INITIATIVE_TRACE")
        evidence_ids = item["evidence_ids"]
        require(type(evidence_ids) is list and all(identifier(e) for e in evidence_ids) and
                len(set(evidence_ids)) == len(evidence_ids) and
                all(e in receipts and receipts[e]["requirement_id"] in refs for e in evidence_ids),
                "INVALID_INITIATIVE_EVIDENCE")
        required_fix_reported = item["kind"] == "REQUIRED_FIX" and any(
            receipts[e]["observed_status"] == "FAIL" and reqs[receipts[e]["requirement_id"]]["mandatory"]
            for e in evidence_ids)
        require(item["reuse_check"] in ("AVAILABLE", "NOT_FOUND", "UNKNOWN"), "INVALID_REUSE_CHECK")
        options = item["options"]
        require(type(options) is list and 2 <= len(options) <= 8, "INVALID_INITIATIVE_OPTIONS")
        by_id = {}
        no_change = []
        kinds = set()
        for opt in options:
            shape(opt, {"id", "kind", "description", "reuse_ref", "assumptions",
                        "estimates", "gates"}, "INVALID_INITIATIVE_OPTION")
            oid = opt["id"]
            require(identifier(oid) and oid not in by_id, "DUPLICATE_INITIATIVE_OPTION")
            require(opt["kind"] in ("NO_CHANGE", "SIMPLE", "REUSE", "NEW") and
                    string(opt["description"]), "INVALID_OPTION_KIND")
            kinds.add(opt["kind"])
            require(string(opt["reuse_ref"]) if opt["kind"] == "REUSE" else opt["reuse_ref"] is None,
                    "INVALID_REUSE_REFERENCE")
            require(type(opt["assumptions"]) is list and len(opt["assumptions"]) <= 30 and
                    all(string(x) and len(x) <= 1000 for x in opt["assumptions"]), "INVALID_OPTION_ASSUMPTIONS")
            est = opt["estimates"]
            shape(est, set(metrics), "INVALID_OPTION_ESTIMATES")
            for k in metrics:
                v = est[k]
                require(v is None or (type(v) is int and (-3 if k == "benefit" else 0) <= v <= 3),
                        "INVALID_ORDINAL_ESTIMATE")
            require(not any(v is None for v in est.values()) or bool(opt["assumptions"]),
                    "UNKNOWN_ESTIMATE_REQUIRES_ASSUMPTION")
            gates = opt["gates"]
            shape(gates, {"scope", "safety", "authority"}, "INVALID_OPTION_GATES")
            require(all(v in ("PASS", "FAIL", "UNKNOWN") for v in gates.values()), "INVALID_OPTION_GATE")
            if opt["kind"] == "NO_CHANGE":
                require(all(type(est[k]) is int and est[k] == 0 for k in
                            ("benefit", "effort", "migration", "delay")), "INVALID_NO_CHANGE_BASELINE")
                no_change.append(opt)
            by_id[oid] = opt
        require(len(no_change) == 1 and bool(kinds & {"SIMPLE", "REUSE"}), "MISSING_SIMPLE_OR_NO_CHANGE")
        require(item["reuse_check"] != "AVAILABLE" or "REUSE" in kinds, "MISSING_REUSE_OPTION")
        base = no_change[0]
        assessed = []
        for opt in options:
            if opt["kind"] == "NO_CHANGE":
                continue
            est, gates = opt["estimates"], opt["gates"]
            if "FAIL" in gates.values():
                decision, reason = "REJECT", "REPORTED_GATE_FAIL"
            elif not set(refs) <= scope:
                decision, reason = "DEFER", "OUTSIDE_CURRENT_TASK"
            elif item["kind"] == "OPTIONAL" and est["delay"] is not None and est["delay"] > 0:
                decision, reason = "DEFER", "FIRST_RESULT_DELAY"
            elif "UNKNOWN" in gates.values() or item["reuse_check"] == "UNKNOWN" or any(
                    v is None for v in est.values()) or any(v is None for v in base["estimates"].values()):
                decision, reason = "REVIEW", "UNRESOLVED_ESTIMATE_OR_GATE"
            elif required_fix_reported:
                decision, reason = "REVIEW", "REPORTED_MANDATORY_FAILURE"
            elif item["kind"] == "REQUIRED_FIX":
                decision, reason = "REVIEW", "REQUIRED_FIX_NOT_SUBSTANTIATED"
            elif all(v == "PASS" for v in base["gates"].values()) and dominates(base["estimates"], est):
                decision, reason = "REJECT", "DOMINATED_BY_NO_CHANGE"
            elif est["benefit"] <= 0 and not dominates(est, base["estimates"]):
                decision, reason = "DEFER", "NO_DECLARED_POSITIVE_VALUE"
            else:
                decision, reason = "REVIEW", "VALUE_TRADEOFF_REQUIRES_REVIEW"
            assessed.append({"option_id": opt["id"], "decision": decision, "reason": reason,
                             "estimates": copy.deepcopy(est)})
        rows.append({"initiative_id": ident, "kind": item["kind"], "requirement_ids": list(refs),
                     "required_fix_reported": required_fix_reported, "no_change_option_id": base["id"],
                     "options": assessed, "acceptance": "NOT_VERIFIED", "authority": "NOT_GRANTED"})
    return {"schema": "promptvn.aci.initiative.projection.v1", "estimate_status": "DECLARED_UNCALIBRATED",
            "initiatives": rows, "execution": "NOT_EXECUTED", "authority": "NOT_GRANTED",
            "acceptance": "NOT_VERIFIED"}


def strategy_projection(baseline, task, revision, roadmap, expected_digest):
    """Read-only SAE dependency and effort projection, not a scheduler or acceptance."""
    require(isinstance(expected_digest, str) and HEX.fullmatch(expected_digest), "MISSING_TRUSTED_ROADMAP")
    shape(roadmap, {"schema", "project_id", "intent_sha256", "source_revision",
                    "decision_ref", "release_requirement_ids", "release_task_ids", "tasks"}, "INVALID_ROADMAP")
    require(contract_digest(roadmap) == expected_digest, "ROADMAP_DIGEST_MISMATCH")
    require(roadmap["schema"] == "promptvn.aci.roadmap.v1" and
            roadmap["project_id"] == baseline["project_id"] and
            roadmap["intent_sha256"] == contract_digest(baseline) and
            roadmap["source_revision"] == revision, "ROADMAP_CONTEXT_MISMATCH")
    require(string(roadmap["decision_ref"]), "MISSING_ROADMAP_DECISION")
    reqs = {r["id"]: r for r in baseline["requirements"]}

    def ids(value, allowed, code):
        require(type(value) is list and bool(value) and all(identifier(x) for x in value) and
                len(set(value)) == len(value) and set(value) <= allowed, code)
        return set(value)

    tasks = roadmap["tasks"]
    require(type(tasks) is list and 0 < len(tasks) <= 200, "INVALID_ROADMAP_TASKS")
    by_id, hard, advisory = {}, {}, {}
    for node in tasks:
        shape(node, {"id", "requirement_ids", "status", "effort", "dependencies",
                     "state_ref", "priority"}, "INVALID_ROADMAP_TASK")
        tid = node["id"]
        require(identifier(tid) and tid not in by_id, "DUPLICATE_ROADMAP_TASK")
        ids(node["requirement_ids"], set(reqs), "INVALID_ROADMAP_TRACE")
        require(node["status"] in ("OPEN", "BLOCKED", "UNKNOWN", "REPORTED_DONE"), "INVALID_ROADMAP_STATUS")
        require(string(node["state_ref"]), "MISSING_ROADMAP_STATE_REF")
        require(node["effort"] is None or (type(node["effort"]) is int and 1 <= node["effort"] <= 1000),
                "INVALID_ROADMAP_EFFORT")
        require(type(node["priority"]) is int and 0 <= node["priority"] <= 3, "INVALID_ROADMAP_PRIORITY")
        deps = node["dependencies"]
        require(type(deps) is list and len(deps) <= 199, "INVALID_ROADMAP_DEPENDENCIES")
        by_id[tid], hard[tid], advisory[tid] = node, [], []
        used = set()
        for dep in deps:
            shape(dep, {"id", "kind", "reason"}, "INVALID_ROADMAP_DEPENDENCY")
            did = dep["id"]
            require(identifier(did) and did != tid and did not in used and
                    dep["kind"] in ("HARD", "ADVISORY") and string(dep["reason"]), "INVALID_ROADMAP_EDGE")
            used.add(did)
            (hard if dep["kind"] == "HARD" else advisory)[tid].append(did)
    for tid in by_id:
        require(set(hard[tid] + advisory[tid]) <= set(by_id), "UNKNOWN_ROADMAP_DEPENDENCY")
    require(task["id"] in by_id and set(task["requirement_ids"]) == set(by_id[task["id"]]["requirement_ids"]),
            "CURRENT_TASK_ROADMAP_MISMATCH")
    release = ids(roadmap["release_task_ids"], set(by_id), "INVALID_RELEASE_TASKS")
    release_reqs = ids(roadmap["release_requirement_ids"], set(reqs), "INVALID_RELEASE_REQUIREMENTS")
    require(release_reqs <= set().union(*(set(by_id[t]["requirement_ids"]) for t in release)),
            "UNCOVERED_RELEASE_REQUIREMENTS")

    # Topological order over declared hard dependencies only; advisory edges are review notes.
    order, pending = [], set(by_id)
    while pending:
        available = sorted(t for t in pending if not (set(hard[t]) & pending))
        require(bool(available), "HARD_DEPENDENCY_CYCLE")
        order.extend(available)
        pending.difference_update(available)
    ancestors = {}
    for tid in order:
        ancestors[tid] = set(hard[tid]).union(*(ancestors[d] for d in hard[tid]))
        if by_id[tid]["status"] == "REPORTED_DONE":
            require(all(by_id[d]["status"] == "REPORTED_DONE" for d in hard[tid]),
                    "DONE_WITH_UNRESOLVED_DEPENDENCY")
    release_closure = release.union(*(ancestors[t] for t in release))
    blockers = {t for t in by_id if by_id[t]["status"] in ("BLOCKED", "UNKNOWN")}
    ready = [t for t in order if by_id[t]["status"] == "OPEN" and
             all(by_id[d]["status"] == "REPORTED_DONE" for d in hard[t])]
    ready.sort(key=lambda t: (t not in release_closure, by_id[t]["priority"], t))
    independent = [t for t in ready if not (ancestors[t] & blockers)]
    missing_effort = sorted(t for t in release_closure if by_id[t]["status"] != "REPORTED_DONE"
                            and by_id[t]["effort"] is None)
    path, total = None, None
    if not missing_effort:
        longest = {}
        for tid in order:
            if tid not in release_closure:
                continue
            if by_id[tid]["status"] == "REPORTED_DONE":
                longest[tid] = (0, ())
                continue
            prefix = max((longest[d] for d in hard[tid]), default=(0, ()))
            longest[tid] = (prefix[0] + by_id[tid]["effort"], prefix[1] + (tid,))
        total, chosen = max(longest[t] for t in release)
        path = list(chosen)
    mandatory = {rid for rid, r in reqs.items() if r["mandatory"]}
    return {"schema": "promptvn.aci.strategy.projection.v1", "roadmap_sha256": expected_digest,
            "snapshot_status": "MATCHED_SUPPLIED_ANCHOR", "release_task_ids": sorted(release),
            "release_requirement_ids": sorted(release_reqs),
            "mandatory_outside_release": sorted(mandatory - release_reqs),
            "release_blockers_reported": sorted(release_closure & blockers),
            "critical_path": path, "remaining_path_effort_units": total,
            "unknown_release_effort_ids": missing_effort,
            "effort_status": "UNKNOWN" if missing_effort else "DECLARED_NOT_ELAPSED_TIME",
            "ready_candidates_reported": ready, "independent_ready_candidates_reported": independent,
            "outside_release_ready_candidates_reported": [t for t in independent if t not in release_closure],
            "advisory_edges": [{"task_id": t, "dependency_id": d} for t in sorted(advisory) for d in advisory[t]],
            "tasks": [{"task_id": t, "status": by_id[t]["status"], "requirement_ids": by_id[t]["requirement_ids"],
                       "in_release_path": t in release_closure,
                       "unresolved_hard_dependencies": sorted(d for d in hard[t] if by_id[d]["status"] != "REPORTED_DONE"),
                       "blocking_ancestors_reported": sorted(ancestors[t] & blockers),
                       "acceptance": "NOT_VERIFIED"} for t in order],
            "execution": "NOT_EXECUTED", "acceptance": "NOT_VERIFIED", "authority": "NOT_GRANTED"}


def reengineering_projection(baseline, task, revision, snapshot, anchor, root, strategy, initiatives):
    """ARE strategic review signals from a separately anchored checkpoint projection."""
    require(isinstance(anchor, str) and HEX.fullmatch(anchor), "MISSING_TRUSTED_ARE_SNAPSHOT")
    shape(snapshot, {"schema", "project_id", "task_id", "intent_sha256", "source_revision",
                     "cycles", "attempts", "signals", "interventions"}, "INVALID_ARE_SNAPSHOT")
    require(contract_digest(snapshot) == anchor, "ARE_SNAPSHOT_MISMATCH")
    require(snapshot["schema"] == "promptvn.aci.are.v1" and
            snapshot["project_id"] == baseline["project_id"] and snapshot["task_id"] == task["id"] and
            snapshot["intent_sha256"] == contract_digest(baseline) and
            snapshot["source_revision"] == revision, "ARE_CONTEXT_MISMATCH")
    used_ids = set()

    def evidence(record):
        require(identifier(record["id"]) and record["id"] not in used_ids, "DUPLICATE_ARE_RECORD")
        used_ids.add(record["id"])
        require(isinstance(record["sha256"], str) and HEX.fullmatch(record["sha256"]) and
                safe_artifact(root, record["artifact_path"]) == record["sha256"], "ARE_EVIDENCE_MISMATCH")

    def records(name, limit):
        items = snapshot[name]
        require(type(items) is list and len(items) <= limit, "INVALID_ARE_RECORDS")
        return items

    cycles = records("cycles", 50)
    streak = 0
    accepted = set()
    previous_sequence = None
    for c in cycles:
        shape(c, {"id", "sequence", "status", "increment_ids", "artifact_path", "sha256"}, "INVALID_ARE_CYCLE")
        evidence(c)
        n = c["sequence"]
        require(type(n) is int and n >= 1 and (previous_sequence is None or n == previous_sequence + 1),
                "NONCONTIGUOUS_ARE_CYCLES")
        previous_sequence = n
        require(c["status"] in ("COMPARABLE_COMPLETED", "WAITING_CI", "EXCLUDED", "UNKNOWN"), "INVALID_ARE_CYCLE_STATUS")
        increments = c["increment_ids"]
        require(type(increments) is list and all(identifier(i) for i in increments) and
                len(set(increments)) == len(increments) and not (set(increments) & accepted),
                "DUPLICATE_OR_INVALID_ARE_INCREMENT")
        require(c["status"] == "COMPARABLE_COMPLETED" or not increments, "UNRESOLVED_CYCLE_CLAIMS_INCREMENT")
        accepted.update(increments)
        streak = streak + 1 if c["status"] == "COMPARABLE_COMPLETED" and not increments else 0
    attempts = records("attempts", 50)
    failures = 0
    approach = None
    previous_sequence = None
    for a in attempts:
        shape(a, {"id", "sequence", "approach_id", "condition_id", "outcome",
                  "artifact_path", "sha256"}, "INVALID_ARE_ATTEMPT")
        evidence(a)
        n = a["sequence"]
        require(type(n) is int and n >= 1 and (previous_sequence is None or n == previous_sequence + 1),
                "NONCONTIGUOUS_ARE_ATTEMPTS")
        previous_sequence = n
        require(identifier(a["approach_id"]) and identifier(a["condition_id"]) and
                a["outcome"] in ("PASS", "FAIL", "UNKNOWN"), "INVALID_ARE_ATTEMPT_STATUS")
        key = (a["approach_id"], a["condition_id"])
        failures = (failures + 1 if key == approach else 1) if a["outcome"] == "FAIL" else 0
        approach = key
    triggers = []
    if streak >= 3:
        triggers.append("STAGNATION_REPORTED")
    if failures >= 2:
        triggers.append("REPEATED_FAILURE_REPORTED")
    signal_kinds = {"BLOCKER_LOOP", "VALUE_DRIFT", "SCOPE_CREEP", "ARCHITECTURE_OVERLOAD",
                    "DEPENDENCY_LOCK", "EVIDENCE_GAP", "COST_ESCALATION", "REGRESSION_LOOP",
                    "STRATEGIC_OPPORTUNITY", "OWNER_REQUEST", "SECURITY", "ACCESS"}
    for s in records("signals", 20):
        shape(s, {"id", "kind", "reason", "artifact_path", "sha256"}, "INVALID_ARE_SIGNAL")
        evidence(s)
        require(s["kind"] in signal_kinds and string(s["reason"]), "INVALID_ARE_SIGNAL_KIND")
        if s["kind"] not in triggers:
            triggers.append(s["kind"])
    # Reuse existing initiative triage; never treat a rejected/deferred option as eligible.
    choices = {}
    if initiatives is not None:
        for i in initiatives["initiatives"]:
            for opt in i["options"]:
                choices[(i["initiative_id"], opt["option_id"])] = opt["decision"]
    options = []
    seen_options = set()
    for proposal in records("interventions", 20):
        shape(proposal, {"initiative_id", "option_id", "level", "adequacy", "preserve_refs",
                         "reason"}, "INVALID_ARE_INTERVENTION")
        key = (proposal["initiative_id"], proposal["option_id"])
        require(all(identifier(x) for x in key) and key in choices and key not in seen_options,
                "UNRELATED_ARE_INTERVENTION")
        seen_options.add(key)
        level = proposal["level"]
        require(type(level) is int and 0 <= level <= 5 and proposal["adequacy"] in ("PASS", "FAIL", "UNKNOWN") and
                string(proposal["reason"]), "INVALID_ARE_LEVEL")
        refs = proposal["preserve_refs"]
        require(type(refs) is list and bool(refs) and len(refs) <= 100 and all(string(x) for x in refs),
                "MISSING_ARE_PRESERVATION")
        options.append({"initiative_id": key[0], "option_id": key[1], "level": level,
                        "adequacy_reported": proposal["adequacy"], "triage": choices[key],
                        "owner_review_required": level >= 3, "preserve_refs": list(refs)})
    eligible = sorted((o for o in options if o["triage"] == "REVIEW" and o["adequacy_reported"] == "PASS"),
                      key=lambda o: (o["level"], o["initiative_id"], o["option_id"]))
    stopped = bool({"SECURITY", "ACCESS"} & set(triggers))
    recommendation = "STOP_AFFECTED_ACTION" if stopped else (
        "REVIEW_STRATEGY" if triggers else "INSUFFICIENT_OR_NO_TRIGGER_REPORTED")
    return {"schema": "promptvn.aci.are.projection.v1", "snapshot_sha256": anchor,
            "triggers_reported": triggers, "comparable_zero_increment_streak": streak,
            "same_approach_condition_failure_streak": failures,
            "recommendation": recommendation,
            "no_change_alternatives": [{"initiative_id": i["initiative_id"],
                                        "option_id": i["no_change_option_id"]}
                                       for i in initiatives["initiatives"]] if initiatives else [],
            "interventions": options,
            "lowest_reported_adequate_review_option": eligible[0] if eligible and triggers and not stopped else None,
            "independent_ready_candidates_reported": strategy["independent_ready_candidates_reported"] if strategy else [],
            "history_status": "REPORTED_NOT_AUTHENTICATED", "phi": None,
            "retry_authorized": False, "reconfiguration": "NOT_EXECUTED",
            "acceptance": "NOT_VERIFIED", "authority": "NOT_GRANTED"}


def counterfactual_projection(baseline, task, revision, roadmap, strategy, initiatives, scenarios):
    """CFE/RPE: hypothetical dependency change and declared risk review, never mutation."""
    require(strategy is not None and initiatives is not None, "CFE_REQUIRES_ROADMAP_AND_INITIATIVES")
    require(type(scenarios) is list and 0 < len(scenarios) <= 20, "INVALID_CFE_SCENARIOS")
    choices = {(i["initiative_id"], o["option_id"]): o
               for i in initiatives["initiatives"] for o in i["options"]}
    categories = {"SECURITY", "PRIVACY", "DATA_RECOVERY", "DEPENDENCY", "REGRESSION"}
    seen, results = set(), []
    for scenario in scenarios:
        shape(scenario, {"initiative_id", "option_id", "hypothesis", "edge_changes", "risks",
                         "pilot"}, "INVALID_CFE_SCENARIO")
        key = (scenario["initiative_id"], scenario["option_id"])
        require(all(identifier(k) for k in key) and key in choices and key not in seen,
                "UNRELATED_OR_DUPLICATE_CFE_SCENARIO")
        seen.add(key)
        require(string(scenario["hypothesis"]), "MISSING_CFE_HYPOTHESIS")
        changes = scenario["edge_changes"]
        require(type(changes) is list and len(changes) <= 10, "INVALID_CFE_EDGE_CHANGES")
        alternate = copy.deepcopy(roadmap)
        nodes = {n["id"]: n for n in alternate["tasks"]}
        changed = set()
        for change in changes:
            shape(change, {"task_id", "dependency_id", "reason"}, "INVALID_CFE_EDGE_CHANGE")
            tid, did = change["task_id"], change["dependency_id"]
            require(identifier(tid) and identifier(did) and tid in nodes and did in nodes
                    and (tid, did) not in changed and string(change["reason"]), "INVALID_CFE_EDGE_CHANGE")
            changed.add((tid, did))
            edges = [e for e in nodes[tid]["dependencies"] if e["id"] == did and e["kind"] == "HARD"]
            require(len(edges) == 1, "CFE_REQUIRES_EXISTING_HARD_EDGE")
            edges[0]["kind"] = "ADVISORY"
            edges[0]["reason"] = change["reason"]
        # A hypothetical snapshot deliberately does not receive the original trusted anchor.
        projected = strategy_projection(baseline, task, revision, alternate, contract_digest(alternate))
        risks = scenario["risks"]
        require(type(risks) is list and 0 < len(risks) <= 40, "INVALID_CFE_RISK_LIST")
        risk_ids, covered, unresolved, critical = set(), set(), [], []
        for risk in risks:
            shape(risk, {"id", "category", "failure_mode", "impact", "likelihood",
                         "owner_ref", "mitigation", "detection", "residual", "reason"}, "INVALID_CFE_RISK")
            rid = risk["id"]
            require(identifier(rid) and rid not in risk_ids, "DUPLICATE_CFE_RISK")
            risk_ids.add(rid)
            require(risk["category"] in categories and
                    all(string(risk[k]) for k in ("failure_mode", "owner_ref", "mitigation",
                                                 "detection", "reason")), "INCOMPLETE_CFE_RISK")
            covered.add(risk["category"])
            require(risk["impact"] in ("LOW", "MEDIUM", "HIGH", "CRITICAL", "UNKNOWN")
                    and risk["likelihood"] in ("LOW", "MEDIUM", "HIGH", "UNKNOWN")
                    and risk["residual"] in ("OPEN", "REPORTED_MITIGATED", "UNKNOWN"), "INVALID_CFE_RISK_LEVEL")
            if risk["residual"] != "REPORTED_MITIGATED" or "UNKNOWN" in (risk["impact"], risk["likelihood"]):
                unresolved.append(rid)
            if risk["impact"] == "CRITICAL" and rid in unresolved:
                critical.append(rid)
        missing = sorted(categories - covered)
        pilot = scenario["pilot"]
        shape(pilot, {"scope", "success_criterion", "stop_condition", "rollback", "data_class"},
              "INVALID_CFE_PILOT")
        require(all(string(pilot[k]) for k in ("scope", "success_criterion", "stop_condition", "rollback")),
                "INCOMPLETE_CFE_PILOT")
        require(pilot["data_class"] in ("SYNTHETIC", "UNKNOWN", "REAL"), "INVALID_CFE_PILOT_DATA")
        triage = choices[key]["decision"]
        if critical or pilot["data_class"] == "REAL" or triage == "REJECT":
            decision = "STOP_REVIEW"
        elif missing or unresolved or pilot["data_class"] == "UNKNOWN" or triage == "DEFER":
            decision = "DEFER_PENDING_RISK_REVIEW"
        else:
            decision = "REVIEW_HYPOTHESIS"
        results.append({"initiative_id": key[0], "option_id": key[1],
                        "baseline_effort_units": strategy["remaining_path_effort_units"],
                        "hypothetical_effort_units": projected["remaining_path_effort_units"],
                        "baseline_blockers": strategy["release_blockers_reported"],
                        "hypothetical_blockers": projected["release_blockers_reported"],
                        "hypothetical_ready": projected["ready_candidates_reported"],
                        "changed_edges": [dict(c) for c in changes],
                        "missing_risk_categories": missing, "unresolved_risk_ids": unresolved,
                        "critical_risk_ids": critical, "decision": decision,
                        "dependency_change_requires_review": bool(changes),
                        "pilot_status": "NOT_RUN", "measurement": "NOT_RUN"})
    return {"schema": "promptvn.aci.cfe_rpe.projection.v1", "scenarios": results,
            "estimate_status": "HYPOTHETICAL_UNVERIFIED", "execution": "NOT_EXECUTED",
            "authority": "NOT_GRANTED", "acceptance": "NOT_VERIFIED"}


def learning_projection(baseline, task, revision, evidence, lessons):
    """KLE proposes scoped lessons; evidence integrity is not semantic proof."""
    require(type(lessons) is list and len(lessons) <= 50, "INVALID_LESSON_LIST")
    receipts = {e["id"]: e for e in evidence}
    scope = set(task["requirement_ids"])
    seen, grouped, by_topic = set(), {}, {}
    for lesson in lessons:
        shape(lesson, {"id", "topic_id", "source_revision", "source_date", "source_ref",
                       "requirement_ids", "evidence_ids", "applicability", "claim",
                       "kind", "review_ref", "rollback_ref"}, "INVALID_LESSON")
        lid, topic = lesson["id"], lesson["topic_id"]
        require(identifier(lid) and identifier(topic) and lid not in seen, "DUPLICATE_OR_INVALID_LESSON_ID")
        seen.add(lid)
        require(lesson["source_revision"] == revision, "STALE_LESSON_SOURCE")
        stamp = lesson["source_date"]
        require(isinstance(stamp, str) and re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", stamp),
                "INVALID_LESSON_DATE")
        try:
            date.fromisoformat(stamp)
        except ValueError:
            raise ValueError("INVALID_LESSON_DATE")
        require(all(string(lesson[k]) and len(lesson[k]) <= 2000 for k in
                    ("source_ref", "applicability", "claim", "review_ref", "rollback_ref")),
                "INCOMPLETE_LESSON_PROVENANCE")
        refs = lesson["requirement_ids"]
        require(type(refs) is list and bool(refs) and all(identifier(x) for x in refs)
                and len(set(refs)) == len(refs) and set(refs) <= scope, "INVALID_LESSON_SCOPE")
        links = lesson["evidence_ids"]
        require(type(links) is list and all(identifier(x) for x in links)
                and len(set(links)) == len(links) and all(x in receipts for x in links),
                "INVALID_LESSON_EVIDENCE")
        require(all(receipts[x]["requirement_id"] in refs for x in links), "UNRELATED_LESSON_EVIDENCE")
        kind = lesson["kind"]
        require(kind in ("HYPOTHESIS", "POSITIVE_OBSERVATION", "NEGATIVE_OBSERVATION"), "INVALID_LESSON_KIND")
        covered = {receipts[x]["requirement_id"] for x in links}
        if kind != "HYPOTHESIS":
            require(covered == set(refs), "LESSON_EVIDENCE_INCOMPLETE")
        if kind == "POSITIVE_OBSERVATION":
            require(all(receipts[x]["observed_status"] == "PASS" for x in links), "POSITIVE_LESSON_CONTRADICTS_EVIDENCE")
        elif kind == "NEGATIVE_OBSERVATION":
            require(any(receipts[x]["observed_status"] == "FAIL" for x in links), "NEGATIVE_LESSON_REQUIRES_FAILURE")
        # Exact whitespace-normalized grouping only; not semantic similarity or policy adoption.
        norm = lambda s: " ".join(s.split())
        topic_key = (topic, tuple(sorted(refs)), norm(lesson["applicability"]))
        key = topic_key + (norm(lesson["claim"]), kind)
        row = grouped.setdefault(key, {"topic_id": topic, "requirement_ids": sorted(refs),
                                       "claim_sha256": contract_digest(norm(lesson["claim"])),
                                       "applicability_sha256": contract_digest(norm(lesson["applicability"])),
                                       "kind": kind, "provenance": [], "evidence_ids": [],
                                       "reuse_status": "REVIEW_REQUIRED", "verification": "NOT_VERIFIED"})
        row["provenance"].append({"lesson_id": lid, "source_revision": revision, "source_date": stamp,
                                  "record_sha256": contract_digest(lesson)})
        row["evidence_ids"] = sorted(set(row["evidence_ids"]) | set(links))
        by_topic.setdefault(topic_key, set()).add(kind)
    for key, row in grouped.items():
        kinds = by_topic[key[:3]]
        row["mixed_observations_reported"] = ("POSITIVE_OBSERVATION" in kinds and
                                              "NEGATIVE_OBSERVATION" in kinds)
        if row["mixed_observations_reported"]:
            row["reuse_status"] = "CONFLICT_REVIEW_REQUIRED"
    return {"schema": "promptvn.aci.kle.projection.v1", "lessons": list(grouped.values()),
            "input_count": len(lessons), "group_count": len(grouped),
            "source_freshness": "CURRENT_REVISION_BOUND_NOT_AUTHENTICATED",
            "deduplication": "EXACT_NORMALIZED_TEXT_ONLY", "policy_update": "NOT_EXECUTED",
            "memory_write": "NOT_EXECUTED", "acceptance": "NOT_VERIFIED", "authority": "NOT_GRANTED"}


def method_projection(context, rows, are, counterfactuals, learning=None):
    """IMR adds advisory methods to a supplied CORE route; never classifies or executes it."""
    shape(context, {"route_level", "risk_level", "gate_status", "signals",
                    "external_method_ids"}, "INVALID_METHOD_CONTEXT")
    require(context["route_level"] in ("SHORT", "STANDARD", "DEEP", "UNKNOWN") and
            context["risk_level"] in ("LOW", "ELEVATED", "HIGH", "UNKNOWN") and
            context["gate_status"] in ("PASS", "FAIL", "UNKNOWN"), "INVALID_METHOD_CONTEXT_LEVEL")
    mapping = {
        "INTENT_DRIFT": ("IAE", "SAE"),
        "STAGNATION": ("ARE", "RCA"),
        "INITIATIVE": ("PIE", "VCE"),
        "COMPLEX_CHOICE": ("CFE", "RPE"),
        "DOUBTFUL_RESULT": ("EVE",),
        "PROMPT_PROBLEM": ("MPE",),
        "LEARNING": ("KLE",),
    }
    declared = context["signals"]
    require(type(declared) is list and len(declared) <= len(mapping) and
            all(isinstance(s, str) and s in mapping for s in declared) and
            len(set(declared)) == len(declared), "INVALID_METHOD_SIGNALS")
    external = context["external_method_ids"]
    require(type(external) is list and len(external) <= 20 and all(identifier(x) for x in external)
            and len(set(external)) == len(external), "INVALID_EXTERNAL_METHODS")
    selected = {}

    def add(method, reason):
        reasons = selected.setdefault(method, [])
        if reason not in reasons:
            reasons.append(reason)

    for signal in sorted(declared):
        for method in mapping[signal]:
            add(method, "DECLARED_" + signal)
    # Prior validated projections may add a review; declarations cannot suppress them.
    if any(r["observed_status"] == "FAIL" or r["review_status"] == "REPORTED_FAIL" for r in rows):
        add("EVE", "REPORTED_REQUIREMENT_FAILURE")
    if are and are["triggers_reported"]:
        add("ARE", "REPORTED_ARE_TRIGGER")
        add("RCA", "REPORTED_ARE_TRIGGER")
        if "VALUE_DRIFT" in are["triggers_reported"] or "SCOPE_CREEP" in are["triggers_reported"]:
            add("IAE", "REPORTED_DRIFT")
            add("SAE", "REPORTED_DRIFT")
    if learning and learning["input_count"]:
        add("KLE", "LESSONS_SUBMITTED")
    if counterfactuals:
        add("CFE", "COUNTERFACTUAL_SUBMITTED")
        add("RPE", "COUNTERFACTUAL_SUBMITTED")
    if context["risk_level"] in ("HIGH", "UNKNOWN"):
        add("RPE", "RISK_REVIEW_REQUIRED")
        add("EVE", "RISK_REVIEW_REQUIRED")
    if context["gate_status"] != "PASS":
        add("EVE", "GATE_REVIEW_REQUIRED")
    stopped = (context["gate_status"] == "FAIL" or
               bool(are and are["recommendation"] == "STOP_AFFECTED_ACTION") or
               bool(counterfactuals and any(s["decision"] == "STOP_REVIEW" for s in counterfactuals["scenarios"])))
    route_review = (context["route_level"] == "UNKNOWN" or context["risk_level"] == "UNKNOWN" or
                    (context["risk_level"] == "HIGH" and context["route_level"] != "DEEP"))
    method_rows = []
    for method, reasons in selected.items():
        availability = ("REFERENCED_SKILL_RUNTIME_UNKNOWN" if method == "RCA" else
                        "STRUCTURAL_PROJECTION_AVAILABLE")
        method_rows.append({"method": method, "reasons": reasons, "availability": availability,
                            "execution": "NOT_EXECUTED"})
    return {"schema": "promptvn.aci.imr.projection.v1", "core_route_reported": context["route_level"],
            "core_route_review_required": route_review, "methods": method_rows,
            "external_methods": [{"method": x, "canon": "UNKNOWN", "execution": "NOT_EXECUTED"} for x in external],
            "recommendation": "STOP_AFFECTED_ACTION" if stopped else (
                "RESTORE_OR_REVIEW" if route_review or context["gate_status"] == "UNKNOWN" or external
                or "KLE" in selected or "RCA" in selected else "ADVISORY_METHOD_SELECTION"),
            "authority": "NOT_GRANTED", "acceptance": "NOT_VERIFIED", "execution": "NOT_EXECUTED"}


def evaluate(baseline, candidate, evidence_root, expected_revision, amendments=None, amendment_head=None,
             comparison_plan_sha256=None, roadmap_sha256=None, are_snapshot_sha256=None):
    # Baseline must be obtained separately from the authorized project source.
    # No self-signed baseline, declared approval, or matching hash grants authority.
    result = {"schema": "promptvn.aci.preflight.v1", "alignment": "INVALID",
              "evidence_integrity": "NOT_RUN", "acceptance": "NOT_VERIFIED",
              "authority": "NOT_GRANTED", "errors": [], "uncovered_requirement_ids": []}
    try:
        require((amendments is None) == (amendment_head is None), "AMENDMENT_INPUT_PAIR_REQUIRED")
        if amendments is not None:
            baseline, head = apply_amendments(baseline, amendments, amendment_head)
            result["amendment_head"] = head
            result["amendment_integrity"] = "MATCHED_TRUSTED_HEAD"
        ids = validate_baseline(baseline)
        fields = BASE_FIELDS | {"task", "evidence"}
        require(type(candidate) is dict and fields <= set(candidate) <= fields | {"reviews", "prompt_history", "prompt_comparison", "initiatives", "roadmap", "are_snapshot", "counterfactuals", "method_context", "lessons"},
                "INVALID_CANDIDATE")
        # Compare JSON types as well as values (Python True == 1).
        immutable = {k: candidate[k] for k in BASE_FIELDS}
        require(json.dumps(immutable, sort_keys=True, ensure_ascii=True) ==
                json.dumps(baseline, sort_keys=True, ensure_ascii=True), "BASELINE_DRIFT")
        require(isinstance(expected_revision, str) and REV.fullmatch(expected_revision), "UNKNOWN_SOURCE_REVISION")
        task = candidate["task"]
        shape(task, {"id", "requirement_ids", "status"}, "INVALID_TASK")
        require(identifier(task["id"]) and task["status"] in ("NOT_RUN", "CAPTURED", "BLOCKED"), "INVALID_TASK_STATUS")
        refs = task["requirement_ids"]
        require(type(refs) is list and bool(refs) and all(identifier(x) for x in refs), "MISSING_TASK_TRACE")
        require(len(set(refs)) == len(refs) and set(refs) <= ids, "INVALID_TASK_TRACE")
        result["alignment"] = "MATCHED"
        ev = candidate["evidence"]
        require(type(ev) is list and len(ev) <= 1000, "INVALID_EVIDENCE_LIST")
        require(not ev or task["status"] != "NOT_RUN", "NOT_RUN_WITH_EVIDENCE")
        require(task["status"] != "CAPTURED" or bool(ev), "CAPTURED_WITHOUT_EVIDENCE")
        seen = set()
        covered = set()
        for e in ev:
            shape(e, {"id", "task_id", "requirement_id", "source_revision", "artifact_path", "sha256", "observed_status"}, "INVALID_EVIDENCE")
            require(identifier(e["id"]) and e["id"] not in seen, "DUPLICATE_EVIDENCE_ID")
            seen.add(e["id"])
            require(e["task_id"] == task["id"] and e["requirement_id"] in refs, "UNRELATED_EVIDENCE")
            require(e["source_revision"] == expected_revision, "STALE_EVIDENCE")
            require(e["observed_status"] in ("PASS", "FAIL"), "INVALID_OBSERVED_STATUS")
            require(isinstance(e["sha256"], str) and HEX.fullmatch(e["sha256"]), "INVALID_EVIDENCE_HASH")
            require(safe_artifact(evidence_root, e["artifact_path"]) == e["sha256"], "EVIDENCE_HASH_MISMATCH")
            covered.add(e["requirement_id"])
        rows = requirement_projection(baseline, task, ev, candidate.get("reviews", []), expected_revision)
        initiatives = initiative_projection(baseline, task, ev, candidate["initiatives"]) if "initiatives" in candidate else None
        require(("roadmap" in candidate) == (roadmap_sha256 is not None), "ROADMAP_INPUT_PAIR_REQUIRED")
        strategy = strategy_projection(baseline, task, expected_revision, candidate["roadmap"], roadmap_sha256) if "roadmap" in candidate else None
        counterfactuals = counterfactual_projection(baseline, task, expected_revision, candidate.get("roadmap"),
                                                   strategy, initiatives, candidate["counterfactuals"]) if "counterfactuals" in candidate else None
        are_initiatives = initiatives
        if counterfactuals is not None:
            # A risk review may narrow ARE recommendations but never grant eligibility.
            are_initiatives = copy.deepcopy(initiatives)
            restricted = {(s["initiative_id"], s["option_id"]): s["decision"] for s in counterfactuals["scenarios"]}
            for item in are_initiatives["initiatives"]:
                for opt in item["options"]:
                    decision = restricted.get((item["initiative_id"], opt["option_id"]))
                    if decision == "STOP_REVIEW":
                        opt["decision"] = "REJECT"
                    elif decision == "DEFER_PENDING_RISK_REVIEW" and opt["decision"] == "REVIEW":
                        opt["decision"] = "DEFER"
        require(("are_snapshot" in candidate) == (are_snapshot_sha256 is not None), "ARE_INPUT_PAIR_REQUIRED")
        are = reengineering_projection(baseline, task, expected_revision, candidate["are_snapshot"],
                                       are_snapshot_sha256, evidence_root, strategy, are_initiatives) if "are_snapshot" in candidate else None
        learning = learning_projection(baseline, task, expected_revision, ev, candidate["lessons"]) if "lessons" in candidate else None
        methods = method_projection(candidate["method_context"], rows, are, counterfactuals, learning) if "method_context" in candidate else None
        require(("prompt_comparison" in candidate) == (comparison_plan_sha256 is not None),
                "COMPARISON_INPUT_PAIR_REQUIRED")
        require("prompt_comparison" not in candidate or "prompt_history" in candidate, "COMPARISON_REQUIRES_HISTORY")
        if "prompt_history" in candidate:
            projection = prompt_projection(baseline, task, ev, rows, expected_revision, candidate["prompt_history"])
            if "prompt_comparison" in candidate:
                comparison = compare_prompts(candidate["prompt_history"], task, candidate["prompt_comparison"],
                                             comparison_plan_sha256, evidence_root)
                projection["comparison"] = comparison["comparison"]
                projection["comparison_result"] = comparison
            result["prompt_projection"] = projection
        if initiatives is not None:
            result["initiative_projection"] = initiatives
        if strategy is not None:
            result["strategy_projection"] = strategy
        if are is not None:
            result["are_projection"] = are
        if counterfactuals is not None:
            result["counterfactual_projection"] = counterfactuals
        if methods is not None:
            result["method_projection"] = methods
        if learning is not None:
            result["learning_projection"] = learning
        result["uncovered_requirement_ids"] = sorted(set(refs) - covered)
        result["requirement_results"] = rows
        result["evidence_integrity"] = "VALID" if ev else "NOT_RUN"
    except (ValueError, OSError, TypeError, UnicodeError, KeyError, RecursionError) as exc:
        # Never echo raw data or filesystem paths from an exception.
        reason = str(exc) if type(exc) is ValueError and re.fullmatch(r"[A-Z_]+", str(exc)) else "INVALID_OR_UNAVAILABLE_INPUT"
        result["errors"].append(reason)
        result["evidence_integrity"] = "INVALID" if result["alignment"] == "MATCHED" else "NOT_RUN"
    return result


def load(path):
    def unique(pairs):
        result = {}
        for k, v in pairs:
            require(k not in result, "DUPLICATE_JSON_KEY")
            result[k] = v
        return result
    with Path(path).open("rb") as f:
        data = f.read(LIMIT + 1)
    require(len(data) <= LIMIT, "OVERSIZE_JSON")
    return json.loads(data, object_pairs_hook=unique)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("baseline", type=Path)
    p.add_argument("candidate", type=Path)
    p.add_argument("--evidence-root", required=True, type=Path)
    p.add_argument("--source-revision", required=True)
    p.add_argument("--amendments", type=Path)
    p.add_argument("--amendment-head")
    p.add_argument("--comparison-plan-sha256")
    p.add_argument("--roadmap-sha256")
    p.add_argument("--are-snapshot-sha256")
    a = p.parse_args()
    try:
        result = evaluate(load(a.baseline), load(a.candidate), a.evidence_root, a.source_revision,
                          load(a.amendments) if a.amendments is not None else None, a.amendment_head,
                          a.comparison_plan_sha256, a.roadmap_sha256, a.are_snapshot_sha256)
    except (ValueError, OSError, TypeError, UnicodeError, RecursionError):
        result = {"alignment": "INVALID", "evidence_integrity": "NOT_RUN", "acceptance": "NOT_VERIFIED", "authority": "NOT_GRANTED", "errors": ["INVALID_OR_UNAVAILABLE_INPUT"]}
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))
    return 2 if result["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
