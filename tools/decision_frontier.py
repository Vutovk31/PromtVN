#!/usr/bin/env python3
"""Deterministic, read-only decision DAG preflight; PromtVN AIS experimental prototype.

Usage: python tools/decision_frontier.py EVALUATIONS/DECISION_FRONTIER_SAMPLE.json
No side effects, network calls, model calls, or third-party packages.
"""
import argparse
import json
from pathlib import Path

VALID_STATUS = {"OPEN", "ANSWERED", "BLOCKED", "NOT_APPLICABLE"}
VALID_KIND = {"FACT", "DECISION", "APPROVAL"}
SATISFIED = {"ANSWERED", "NOT_APPLICABLE"}


def analyze(payload, max_questions=None):
    if not isinstance(payload, dict) or not isinstance(payload.get("questions"), list):
        raise ValueError("Expected JSON object with questions array")
    items = payload["questions"]
    found = {}
    for item in items:
        if not isinstance(item, dict):
            raise ValueError("Each question must be an object")
        ident = item.get("id")
        if not isinstance(ident, str) or not ident.strip() or ident in found:
            raise ValueError("Question IDs must be nonempty and unique")
        if item.get("status") not in VALID_STATUS or item.get("kind") not in VALID_KIND:
            raise ValueError("Invalid status or kind for " + ident)
        deps = item.get("depends_on", [])
        if not isinstance(deps, list) or any(not isinstance(d, str) for d in deps) or len(deps) != len(set(deps)):
            raise ValueError("Invalid dependency list for " + ident)
        if item["status"] == "ANSWERED" and not item.get("answer"):
            raise ValueError("ANSWERED must contain actual answer for " + ident)
        if item["status"] == "NOT_APPLICABLE" and not item.get("reason"):
            raise ValueError("NOT_APPLICABLE must contain reason for " + ident)
        found[ident] = item
    for ident, item in found.items():
        for dep in item.get("depends_on", []):
            if dep not in found:
                raise ValueError(f"Unknown dependency {dep} of {ident}")
    colors = {}
    def visit(ident):
        if colors.get(ident) == 1:
            raise ValueError("Decision dependency cycle involving " + ident)
        if colors.get(ident) == 2:
            return
        colors[ident] = 1
        for dep in found[ident].get("depends_on", []):
            visit(dep)
        colors[ident] = 2
    for ident in found:
        visit(ident)
    eligible = []
    waiting = []
    blocked = []
    answered = []
    for ident, item in found.items():
        status = item["status"]
        if status in SATISFIED:
            answered.append(ident)
        elif status == "BLOCKED":
            blocked.append(ident)
        else:
            blockers = [d for d in item.get("depends_on", []) if found[d]["status"] not in SATISFIED]
            if blockers:
                waiting.append({"id": ident, "blocked_by": blockers})
            else:
                eligible.append({"id": ident, "kind": item["kind"], "question": item.get("question", ""), "recommended_option": item.get("recommended_option"), "requires_owner_approval": item["kind"] == "APPROVAL"})
    # Facts are verified against sources, not presented as owner decision questions.
    fact_checks = [item for item in eligible if item["kind"] == "FACT"]
    eligible = [item for item in eligible if item["kind"] != "FACT"]
    # Prioritize explicit owner approvals before ordinary choices.
    order = {"APPROVAL": 0, "DECISION": 1, "FACT": 2}
    eligible.sort(key=lambda x: (order[x["kind"]], x["id"]))
    if max_questions is not None:
        if not isinstance(max_questions, int) or max_questions < 1:
            raise ValueError("max_questions must be positive integer")
        selected, deferred = eligible[:max_questions], eligible[max_questions:]
    else:
        selected, deferred = eligible, []
    return {
        "schema_version": "0.1",
        "total": len(items),
        "ready_frontier": selected,
        "fact_checks": fact_checks,
        "deferred_frontier_ids": [i["id"] for i in deferred],
        "waiting": waiting,
        "blocked": blocked,
        "resolved": answered,
        "owner_gate_required": any(i["kind"] == "APPROVAL" and i["status"] not in SATISFIED for i in items),
        "note": "FACT checks require source lookup; only DECISION/APPROVAL are owner-facing. Advisory read-only; no execution authority.",
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("input", help="JSON decision tree")
    parser.add_argument("--max-questions", type=int, default=5)
    args = parser.parse_args()
    data = json.loads(Path(args.input).read_text(encoding="utf-8"))
    print(json.dumps(analyze(data, args.max_questions), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
