import importlib.util
from pathlib import Path
from unittest.mock import patch
import csv
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("validate_skill.py")
spec = importlib.util.spec_from_file_location("skill_validation", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class SkillContractTests(unittest.TestCase):
    def test_current_package(self):
        self.assertEqual(module.validate(), [])

    def test_repo_root_resolves_to_existing_catalog_and_skill(self):
        self.assertEqual(module.ROOT, SCRIPT.resolve().parents[3])
        self.assertTrue((module.ROOT / "CORE/MASTER_PROTOCOL.md").is_file())
        self.assertTrue(module.SKILL.is_file())
        self.assertTrue(module.CATALOG.is_file())

    def test_missing_skill_is_rejected(self):
        with patch.object(module, "SKILL", Path("/nonexistent/SKILL.md")):
            self.assertIn("SKILL.md missing", module.validate())

    def test_invalid_frontmatter_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            skill = Path(directory) / "SKILL.md"
            skill.write_text("name: invalid\ndescription: missing delimiters", encoding="utf-8")
            with patch.object(module, "SKILL", skill):
                self.assertIn("Missing YAML frontmatter", module.validate())

    def test_missing_reference_is_rejected(self):
        with patch.object(module, "REFS", ["nonexistent-reference.md"]):
            self.assertTrue(any("Missing reference" in error for error in module.validate()))

    def test_missing_catalog_entry_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            catalog = Path(directory) / "catalog.csv"
            catalog.write_text("Skill,Description,Path,Status\nother,other,other,PROPOSED\n", encoding="utf-8")
            with patch.object(module, "CATALOG", catalog):
                self.assertIn("Expected exactly one skill catalog entry", module.validate())

    def test_duplicate_catalog_entry_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            catalog = Path(directory) / "catalog.csv"
            row = "prompt-vn-engineer,desc,SKILLS/prompt-vn-engineer/SKILL.md,PROPOSED\n"
            catalog.write_text("Skill,Description,Path,Status\n" + row + row, encoding="utf-8")
            with patch.object(module, "CATALOG", catalog):
                self.assertIn("Expected exactly one skill catalog entry", module.validate())

    def test_missing_workflow_stage_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            skill = Path(directory) / "SKILL.md"
            skill.write_text("---\nname: prompt-vn-engineer\ndescription: A sufficiently long description of this engineering skill and when to use it.\n---\nRESTORE ROUTE PLAN EXECUTE VERIFY", encoding="utf-8")
            with patch.object(module, "SKILL", skill):
                self.assertIn("Missing workflow stage: RECORD", module.validate())

    def test_explicit_missing_dependency_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            skill = root / "SKILLS/prompt-vn-engineer/SKILL.md"
            skill.parent.mkdir(parents=True)
            skill.write_text(module.SKILL.read_text(encoding="utf-8-sig") +
                             "\n`CORE/nonexistent-test-dependency.md`\n", encoding="utf-8")
            with patch.object(module, "ROOT", root), patch.object(module, "SKILL", skill):
                self.assertIn("Missing skill dependency: CORE/nonexistent-test-dependency.md", module.validate())

    def test_explicit_dependency_escape_is_rejected(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory) / "repo"
            skill = root / "SKILLS/prompt-vn-engineer/SKILL.md"
            skill.parent.mkdir(parents=True)
            outside = root.parent / "outside.md"
            outside.write_text("outside", encoding="utf-8")
            skill.write_text(module.SKILL.read_text(encoding="utf-8-sig") +
                             "\n`../../../outside.md`\n", encoding="utf-8")
            with patch.object(module, "ROOT", root), patch.object(module, "SKILL", skill):
                self.assertIn("Dependency escapes repository: ../../../outside.md", module.validate())

if __name__ == "__main__":
    unittest.main()
