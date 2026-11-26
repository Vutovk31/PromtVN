import copy
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import aci_alignment as m

REV = "a" * 40


class AlignmentTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        text = "Создать CRM"
        self.base = {"schema": m.SCHEMA, "project_id": "EXAMPLE",
                     "original_prompt": {"text": text, "sha256": m.digest(text.encode())},
                     "goal": "Working client cards",
                     "requirements": [{"id": "REQ-001", "text": "Card", "source": "owner",
                                       "mandatory": True, "acceptance": "Create and reopen card"}],
                     "autonomy": {"level": "A1", "approved": False, "prohibited": sorted(m.PROTECTED)}}
        self.c = copy.deepcopy(self.base)
        self.c.update(task={"id": "TASK-001", "requirement_ids": ["REQ-001"], "status": "NOT_RUN"}, evidence=[])

    def check(self):
        return m.evaluate(self.base, self.c, self.root, REV)

    def capture(self):
        data = b"synthetic test output"
        (self.root / "out.txt").write_bytes(data)
        self.c["task"]["status"] = "CAPTURED"
        self.c["evidence"] = [{"id": "EV-001", "task_id": "TASK-001", "requirement_id": "REQ-001",
                               "source_revision": REV, "artifact_path": "out.txt",
                               "sha256": m.digest(data), "observed_status": "PASS"}]

    def test_matched_without_evidence_is_not_accepted(self):
        r = self.check()
        self.assertEqual(r["alignment"], "MATCHED")
        self.assertEqual(r["evidence_integrity"], "NOT_RUN")
        self.assertEqual(r["uncovered_requirement_ids"], ["REQ-001"])
        self.assertEqual(r["acceptance"], "NOT_VERIFIED")
        self.assertEqual(r["authority"], "NOT_GRANTED")

    def test_rehashed_original_cannot_override_baseline(self):
        self.c["original_prompt"] = {"text": "Build ERP", "sha256": m.digest(b"Build ERP")}
        self.assertIn("BASELINE_DRIFT", self.check()["errors"])

    def test_goal_requirements_and_autonomy_are_protected(self):
        for k, v in [("goal", "New goal"), ("requirements", []),
                     ("autonomy", {"level": "A5", "approved": True, "prohibited": []})]:
            with self.subTest(k=k):
                old = self.c[k]
                self.c[k] = v
                self.assertIn("BASELINE_DRIFT", self.check()["errors"])
                self.c[k] = old

    def test_boolean_numeric_alias_is_not_same_contract(self):
        self.c["requirements"][0]["mandatory"] = 1
        self.assertIn("BASELINE_DRIFT", self.check()["errors"])
        self.c = copy.deepcopy(self.base)
        self.c.update(task={"id": "TASK-001", "requirement_ids": ["REQ-001"], "status": "NOT_RUN"}, evidence=[])
        self.c["autonomy"]["approved"] = 0
        self.assertIn("BASELINE_DRIFT", self.check()["errors"])

    def test_unknown_or_missing_task_link(self):
        for refs in [[], ["REQ-999"], ["REQ-001", "REQ-001"]]:
            with self.subTest(refs=refs):
                self.c["task"]["requirement_ids"] = refs
                self.assertTrue(self.check()["errors"])

    def test_missing_acceptance_and_duplicate_requirements(self):
        self.base["requirements"][0]["acceptance"] = ""
        self.assertIn("INCOMPLETE_REQUIREMENT", self.check()["errors"])
        self.base["requirements"][0]["acceptance"] = "Reopen"
        self.base["requirements"].append(copy.deepcopy(self.base["requirements"][0]))
        self.assertIn("DUPLICATE_OR_INVALID_REQUIREMENT_ID", self.check()["errors"])

    def test_valid_capture_never_grants_semantic_acceptance(self):
        self.capture()
        r = self.check()
        self.assertEqual(r["errors"], [])
        self.assertEqual(r["evidence_integrity"], "VALID")
        self.assertEqual(r["uncovered_requirement_ids"], [])
        self.assertEqual(r["acceptance"], "NOT_VERIFIED")
        self.assertEqual(r["authority"], "NOT_GRANTED")

    def test_false_pass_and_capture_without_evidence(self):
        self.c["task"]["status"] = "PASS"
        self.assertIn("INVALID_TASK_STATUS", self.check()["errors"])
        self.c["task"]["status"] = "CAPTURED"
        self.assertIn("CAPTURED_WITHOUT_EVIDENCE", self.check()["errors"])

    def test_missing_tampered_and_stale_evidence(self):
        self.capture()
        self.c["evidence"][0]["source_revision"] = "b" * 40
        self.assertIn("STALE_EVIDENCE", self.check()["errors"])
        self.c["evidence"][0]["source_revision"] = REV
        (self.root / "out.txt").write_bytes(b"tampered")
        self.assertIn("EVIDENCE_HASH_MISMATCH", self.check()["errors"])
        (self.root / "out.txt").unlink()
        self.assertEqual(self.check()["evidence_integrity"], "INVALID")

    def test_unsafe_evidence_path_and_unrelated_receipt(self):
        self.capture()
        for path in ["../out.txt", "/tmp/out.txt", "C:/out.txt", ".git/config", "a\\b"]:
            with self.subTest(path=path):
                self.c["evidence"][0]["artifact_path"] = path
                self.assertIn("UNSAFE_EVIDENCE_PATH", self.check()["errors"])
        self.c["evidence"][0]["task_id"] = "TASK-999"
        self.assertIn("UNRELATED_EVIDENCE", self.check()["errors"])

    def test_symlink_evidence(self):
        self.capture()
        try:
            (self.root / "alias.txt").symlink_to(self.root / "out.txt")
        except (OSError, NotImplementedError):
            self.skipTest("symlink unavailable")
        self.c["evidence"][0]["artifact_path"] = "alias.txt"
        self.assertIn("SYMLINK_EVIDENCE", self.check()["errors"])

    def test_cli_and_duplicate_json_key(self):
        a, b = self.root / "baseline.json", self.root / "candidate.json"
        a.write_text(json.dumps(self.base), encoding="utf-8")
        b.write_text(json.dumps(self.c), encoding="utf-8")
        args = [sys.executable, str(Path(m.__file__)), str(a), str(b), "--evidence-root", str(self.root), "--source-revision", REV]
        p = subprocess.run(args, capture_output=True, text=True)
        self.assertEqual(p.returncode, 0, p.stderr)
        self.assertEqual(json.loads(p.stdout)["acceptance"], "NOT_VERIFIED")
        b.write_text('{"schema":1,"schema":2}', encoding="utf-8")
        p = subprocess.run(args, capture_output=True, text=True)
        self.assertEqual(p.returncode, 2)
        self.assertEqual(json.loads(p.stdout)["alignment"], "INVALID")


if __name__ == "__main__":
    unittest.main()
