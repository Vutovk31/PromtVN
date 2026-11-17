#!/usr/bin/env python3
"""Read-only PROJECT OS contract regression. Run from repository root:
python3 -m unittest -v tests/test_projectos_contract.py
Static contract checks only; NEVER describe as independent agent acceptance.
"""
from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]

def read(path):
    return (ROOT / path).read_text(encoding="utf-8")

class ProjectOSContractTests(unittest.TestCase):
    def test_precedence_complete_and_ordered(self):
        s = read("FRAMEWORKS/PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md")
        section = s.split("## Routing precedence", 1)[1].split("## Shared terminal", 1)[0]
        self.assertEqual([int(x) for x in re.findall(r"^([1-8])\. ", section, re.M)], list(range(1, 9)))

    def test_terminal_envelope(self):
        s = read("FRAMEWORKS/PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md")
        for field in ("VERDICT", "BLOCKERS", "OPEN_TBDS", "NEXT_BEST_ACTION", "HANDOFF_PACKAGE", "artifact_type", "required_next_input_for"):
            with self.subTest(field=field):
                self.assertIn(field, s)

    def test_typed_module_boundaries(self):
        s = read("FRAMEWORKS/PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md")
        for field in ("EXECUTION_EVIDENCE", "AUDIT_PACKAGE", "final_arbiter_verdict", "READ ONLY / DEVELOPMENT STOP"):
            with self.subTest(field=field):
                self.assertIn(field, s)

    def test_existing_owners_preserved(self):
        s = read("CORE/AUTHORITY_AND_SSOT.md")
        for owner in ("MATS", "UniPromt", "PromtVN"):
            with self.subTest(owner=owner):
                self.assertIn(owner, s)
        self.assertIn("does not create an executor", read("FRAMEWORKS/PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md"))

    def test_existing_files_link_contract(self):
        for path in ("CORE/ROUTER.md", "FRAMEWORKS/PROJECT_OS_01_13.md", "SKILLS/context-handoff/SKILL.md", "SKILLS/verify-evidence/SKILL.md"):
            with self.subTest(path=path):
                self.assertIn("PROJECT_OS_HANDOFF_ROUTING_CANDIDATE.md", read(path))

    def test_no_duplicate_checkpoint_template(self):
        self.assertTrue((ROOT / "TEMPLATES/CHECKPOINT.md").is_file())
        self.assertTrue((ROOT / "TEMPLATES/EVIDENCE_RECEIPT.json").is_file())
        self.assertTrue((ROOT / "TEMPLATES/RELEASE_GATE.md").is_file())

if __name__ == "__main__":
    unittest.main()
