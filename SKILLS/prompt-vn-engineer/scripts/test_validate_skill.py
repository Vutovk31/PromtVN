import importlib.util
from pathlib import Path
import tempfile
import unittest

SCRIPT = Path(__file__).with_name("validate_skill.py")
spec = importlib.util.spec_from_file_location("skill_validation", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class SkillContractTests(unittest.TestCase):
    def test_current_package(self):
        self.assertEqual(module.validate(), [])
    def test_name_format(self):
        self.assertRegex("prompt-vn-engineer", r"^[a-z0-9-]{1,64}$")
    def test_reference_count(self):
        self.assertEqual(len(module.REFS), 2)

if __name__ == "__main__":
    unittest.main()
