"""Offline contract tests; not an AI agent behavior benchmark."""
import json
import unittest
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "tools"))
from decision_frontier import analyze


class TestDecisionFrontier(unittest.TestCase):
    def setUp(self):
        path = Path(__file__).resolve().parents[1] / "EVALUATIONS/DECISION_FRONTIER_SAMPLE.json"
        self.sample = json.loads(path.read_text(encoding="utf-8"))

    def test_ready_frontier_excludes_unresolved_dependents(self):
        report = analyze(self.sample)
        self.assertEqual([x["id"] for x in report["ready_frontier"]], ["Q-004", "Q-002"])
        self.assertEqual(report["waiting"], [{"id": "Q-003", "blocked_by": ["Q-002"]}])

    def test_explicit_owner_gate_not_authorization(self):
        report = analyze(self.sample)
        self.assertTrue(report["owner_gate_required"])
        self.assertTrue(report["ready_frontier"][0]["requires_owner_approval"])

    def test_pending_approval_behind_dependency_keeps_owner_gate(self):
        payload = {"questions": [
            {"id": "FACT-1", "kind": "FACT", "status": "OPEN", "depends_on": [], "question": "Verify source"},
            {"id": "APPROVAL-1", "kind": "APPROVAL", "status": "OPEN", "depends_on": ["FACT-1"], "question": "Approve change"},
        ]}
        report = analyze(payload)
        self.assertTrue(report["owner_gate_required"])
        self.assertEqual(report["ready_frontier"], [])
        self.assertEqual([x["id"] for x in report["fact_checks"]], ["FACT-1"])
        self.assertEqual(report["waiting"], [{"id": "APPROVAL-1", "blocked_by": ["FACT-1"]}])

    def test_limit_preserves_unasked_questions(self):
        report = analyze(self.sample, 1)
        self.assertEqual(len(report["ready_frontier"]), 1)
        self.assertEqual(report["deferred_frontier_ids"], ["Q-002"])

    def test_cycle_rejected(self):
        self.sample["questions"][0]["depends_on"] = ["Q-003"]
        with self.assertRaisesRegex(ValueError, "cycle"):
            analyze(self.sample)

    def test_missing_dependency_rejected(self):
        self.sample["questions"][1]["depends_on"] = ["NON_EXISTENT"]
        with self.assertRaisesRegex(ValueError, "Unknown dependency"):
            analyze(self.sample)

    def test_duplicate_question_rejected(self):
        self.sample["questions"].append(dict(self.sample["questions"][0]))
        with self.assertRaisesRegex(ValueError, "unique"):
            analyze(self.sample)

    def test_answer_requires_answer(self):
        self.sample["questions"][0].pop("answer")
        with self.assertRaisesRegex(ValueError, "ANSWERED"):
            analyze(self.sample)

    def test_na_requires_reason(self):
        self.sample["questions"][0]["status"] = "NOT_APPLICABLE"
        self.sample["questions"][0].pop("reason", None)
        with self.assertRaisesRegex(ValueError, "NOT_APPLICABLE"):
            analyze(self.sample)

    def test_fact_is_not_automatically_questioned_when_known(self):
        report = analyze(self.sample)
        self.assertNotIn("Q-001", [x["id"] for x in report["ready_frontier"]])
        self.assertIn("Q-001", report["resolved"])

    def test_no_hallucinated_result_for_blocked(self):
        report = analyze(self.sample)
        self.assertIn("Q-005", report["blocked"])
        self.assertNotIn("Q-005", report["resolved"])

    def test_empty_questions_supported(self):
        report = analyze({"questions": []})
        self.assertEqual(report["total"], 0)
        self.assertEqual(report["ready_frontier"], [])

    def test_bad_cap_rejected(self):
        with self.assertRaisesRegex(ValueError, "positive"):
            analyze(self.sample, 0)


if __name__ == "__main__":
    unittest.main()
