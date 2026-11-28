import importlib.util
import io
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import zipfile

SCRIPT = Path(__file__).with_name("build_portable_skill.py")
spec = importlib.util.spec_from_file_location("portable_skill", SCRIPT)
m = importlib.util.module_from_spec(spec)
spec.loader.exec_module(m)

class PortableSkillTests(unittest.TestCase):
    def test_clean_install_and_reproducibility(self):
        first = m.build()
        self.assertEqual(first, m.build())
        self.assertEqual(set(m.verify(first)["files"]), set(m.FILES))
        with tempfile.TemporaryDirectory() as d:
            with zipfile.ZipFile(io.BytesIO(first)) as z:
                z.extractall(d)
            root = Path(d)
            validator = root / (m.SKILL + "scripts/validate_skill.py")
            result = subprocess.run([sys.executable, str(validator)], cwd=d,
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_library_catalog_matches_source_and_archive(self):
        import csv
        source = {p.parent.name: p.relative_to(m.ROOT).as_posix()
                  for p in (m.ROOT / "SKILLS").glob("*/SKILL.md")}
        self.assertIn("design-reference-to-interface", source)
        with zipfile.ZipFile(io.BytesIO(m.build())) as z:
            rows = list(csv.DictReader(z.read("KNOWLEDGE_SOURCES/SKILL_CATALOG.csv")
                                      .decode("utf-8-sig").splitlines()))
            self.assertEqual(len(rows), len(source))
            self.assertEqual({r["Skill"]: r["Path"] for r in rows}, source)
            self.assertTrue(set(source.values()) <= set(z.namelist()))
            self.assertIn("SKILLS/design-reference-to-interface/references/PROMPT_TEMPLATES.md",
                          z.namelist())

    def test_bug_route_uses_packaged_regression_methods(self):
        with zipfile.ZipFile(io.BytesIO(m.build())) as z:
            router = z.read("CORE/ROUTER.md").decode()
            self.assertIn("| Ошибка / падение | diagnose-rca | tdd-vertical-slice, verify-evidence |",
                          router)
            for name in ("diagnose-rca", "tdd-vertical-slice", "verify-evidence"):
                self.assertIn(f"SKILLS/{name}/SKILL.md", z.namelist())

    def test_catalog_and_router_drift_fail_closed(self):
        cases = (
            (m.CATALOG, "design-reference-to-interface,", "duplicate-skill,",
             "Skill catalog does not match"),
            ("CORE/ROUTER.md", "diagnose-rca |", "unknown-skill |",
             "Unknown CORE Router skill"),
        )
        for name, old, new, error in cases:
            with self.subTest(name=name), tempfile.TemporaryDirectory() as d:
                root = Path(d)
                self.fixture(root)
                target = root / name
                target.write_bytes(target.read_bytes().replace(old.encode(), new.encode()))
                with self.assertRaisesRegex(ValueError, error):
                    m.build(root)

    def test_framework_and_template_reference_drift_fail_closed(self):
        for ref in ("FRAMEWORKS/missing.md", "TEMPLATES/missing.yaml"):
            with self.subTest(ref=ref), tempfile.TemporaryDirectory() as d:
                root = Path(d)
                self.fixture(root)
                target = root / "SKILLS/design-reference-to-interface/references/PROMPT_TEMPLATES.md"
                with target.open("a", encoding="utf-8") as f:
                    f.write(f"\n`{ref}`\n")
                with self.assertRaisesRegex(ValueError, "Unreviewed transitive dependency"):
                    m.build(root)

    def test_missing_profile_reference_fails_closed(self):
        name = "SKILLS/design-reference-to-interface/references/PROMPT_TEMPLATES.md"
        self.assertIn(name, m.FILES)
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            (root / name).unlink()
            with self.assertRaisesRegex(ValueError, "Missing dependency: .*PROMPT_TEMPLATES"):
                m.build(root)

    def test_nextcycle_reference_is_required_and_packaged(self):
        name = m.SKILL + "references/nextcycle.md"
        archive = m.build()
        self.assertIn(name, m.REQUIRED)
        self.assertEqual(m.verify(archive)["files"][name]["role"], "required")
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            source = z.read(name)
            self.assertEqual(source, (m.ROOT / name).read_bytes())
            entrypoint = z.read(m.SKILL + "SKILL.md").decode("utf-8")
            for marker in ("NEXT CYCLE", "references/nextcycle.md", "G1–G5 fail closed",
                           "UNKNOWN is not GAP", "ALBR"):
                self.assertIn(marker, entrypoint)
            # Static completeness only; not a model-behavior benchmark.
            text = source.decode("utf-8")
            for n in range(1, 17):
                self.assertIn("| NC%02d |" % n, text)

    def test_nextcycle_hybrid_contract_is_packaged(self):
        with zipfile.ZipFile(io.BytesIO(m.build())) as z:
            text = z.read(m.SKILL + "references/nextcycle.md").decode("utf-8")
            entry = z.read(m.SKILL + "SKILL.md").decode("utf-8")
            for marker in ("version: '1.1'", "AUTO CYCLE", "MANUAL CYCLE",
                           "60 минут", "ACTIVATE NEXT CYCLE", "NOT_CONFIGURED",
                           "PAUSE NEXT CYCLE", "RESUME NEXT CYCLE", "expected-SHA",
                           "не глобальный mutex", "расписание без изменений"):
                self.assertIn(marker, text)
            for n in range(1, 7):
                self.assertIn("| NCH%02d |" % n, text)
            for marker in ("ACTIVATE NEXT CYCLE", "60 minutes",
                           "Ordinary NEXT CYCLE never reschedules", "expected-SHA",
                           "NOT_CONFIGURED"):
                self.assertIn(marker, entry)

    def test_master_control_contract_is_packaged(self):
        # Packaging/spec regression only; no claim of real agent behavior.
        name = m.SKILL + "references/progress-report.md"
        self.assertIn(name, m.REQUIRED)
        with zipfile.ZipFile(io.BytesIO(m.build())) as z:
            text = z.read(name).decode("utf-8")
            entry = z.read(m.SKILL + "SKILL.md").decode("utf-8")
            nextcycle = z.read(m.SKILL + "references/nextcycle.md").decode("utf-8")
            for marker in ("MASTER CONTROL", "Prompt O1", "one recommended action",
                           "AUDIT + ANALYTICS", "ALIGN / ROADMAP REVIEW",
                           "ARE / REENGINEER", "VERIFY / UAT", "DELIVERY",
                           "RESTORE", "DECIDE / CUSTOM", "STOP",
                           "read-only", "self-contained actionable prompt",
                           "restore live state first", "no automatic execution",
                           "WAITING_USER", "SKYNET evolution proposal"):
                self.assertIn(marker, text)
            self.assertIn("MASTER CONTROL", entry)
            self.assertIn("references/progress-report.md", entry)
            self.assertIn("MASTER CONTROL", nextcycle)
            self.assertEqual(z.read(name), (m.ROOT / name).read_bytes())


    def test_master_control_v2_queue_contract_is_packaged(self):
        # Static contract/clean-package regression, not model execution evidence.
        name = m.SKILL + "references/progress-report.md"
        self.assertIn(name, m.REQUIRED)
        with zipfile.ZipFile(io.BytesIO(m.build())) as z:
            report = z.read(name).decode("utf-8")
            entry = z.read(m.SKILL + "SKILL.md").decode("utf-8")
            nextcycle = z.read(m.SKILL + "references/nextcycle.md").decode("utf-8")
            for marker in ("Adaptive Mission Queue", "stable project-local ID",
                           "SELECT & RUN", "EXECUTE ALL", "RESUME QUEUE",
                           "PENDING", "READY", "IN_PROGRESS", "COMPLETED",
                           "BLOCKED", "DEFERRED", "SUPERSEDED", "CANCELLED",
                           "no implicit execution of unselected prerequisites",
                           "G1–G5 fail closed", "not a global mutex",
                           "NOT_SAVED", "finite snapshot", "one-slice limit",
                           "no automatic batch", "behavioral specifications, NOT_RUN"):
                self.assertIn(marker, report)
            for n in range(1, 13):
                self.assertIn("| AMQ%02d |" % n, report)
            for text in (entry, nextcycle):
                for marker in ("Adaptive Mission Queue", "SELECT & RUN",
                               "EXECUTE ALL", "RESUME QUEUE", "NOT_SAVED"):
                    self.assertIn(marker, text)
            self.assertEqual(z.read(name), (m.ROOT / name).read_bytes())

    def test_missing_nextcycle_reference_fails_closed(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            (root / (m.SKILL + "references/nextcycle.md")).unlink()
            with self.assertRaisesRegex(ValueError, "Missing dependency: .*nextcycle"):
                m.build(root)

    def test_albr_reference_is_required_and_packaged(self):
        name = m.SKILL + "references/albr.md"
        archive = m.build()
        self.assertIn(name, m.REQUIRED)
        self.assertEqual(m.verify(archive)["files"][name]["role"], "required")
        with zipfile.ZipFile(io.BytesIO(archive)) as z:
            source = z.read(name)
            self.assertEqual(source, (m.ROOT / name).read_bytes())
            text = source.decode("utf-8")
            for n in range(1, 13):
                self.assertIn("ALBR-%02d:" % n, text)
            entrypoint = z.read(m.SKILL + "SKILL.md").decode("utf-8")
            for marker in ("references/albr.md", "G1–G5 retain authority",
                           "stops the affected operation immediately",
                           "no secondary SSOT", "current owner-authorized trigger"):
                self.assertIn(marker, entrypoint)

    def test_missing_albr_reference_fails_closed(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            (root / (m.SKILL + "references/albr.md")).unlink()
            with self.assertRaisesRegex(ValueError, "Missing dependency: .*albr"):
                m.build(root)

    def fixture(self, root):
        for name in m.FILES:
            dest = root / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(m.ROOT / name, dest)

    def test_missing_dependency(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            (root / "CORE/ROUTER.md").unlink()
            with self.assertRaisesRegex(ValueError, "Missing dependency"):
                m.build(root)

    def test_unreviewed_dependency(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            with (root / (m.SKILL + "SKILL.md")).open("a", encoding="utf-8") as f:
                f.write("\n\x60../../unreviewed.md\x60\n")
            with self.assertRaisesRegex(ValueError, "Unreviewed entrypoint dependency"):
                m.build(root)

    def test_transitive_reference_drift_is_rejected(self):
        for reference in ("\x60CORE/unreviewed.md\x60", "[new](../../../unreviewed.md)",
                          "\x60../../../../escape.md\x60", "\x60/etc/passwd.md\x60"):
            with self.subTest(reference=reference), tempfile.TemporaryDirectory() as d:
                root = Path(d)
                self.fixture(root)
                target = root / (m.SKILL + "references/engineering-cycles.md")
                with target.open("a", encoding="utf-8") as f:
                    f.write("\n" + reference + "\n")
                with self.assertRaisesRegex(ValueError, "Unreviewed transitive dependency|Unsafe portable reference"):
                    m.build(root)

    def test_historical_exception_is_source_scoped(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            with (root / (m.SKILL + "references/engineering-cycles.md")).open("a", encoding="utf-8") as f:
                f.write("\n\x60AGENTS.md\x60\n")
            with self.assertRaisesRegex(ValueError, "Unreviewed transitive dependency"):
                m.build(root)

    def test_verify_rejects_unreviewed_reference_even_with_matching_manifest(self):
        import json
        buf = io.BytesIO()
        name = m.SKILL + "references/engineering-cycles.md"
        with zipfile.ZipFile(io.BytesIO(m.build())) as source, zipfile.ZipFile(buf, "w") as target:
            payload = {n: source.read(n) for n in source.namelist()}
            payload[name] += b"\n\x60CORE/unreviewed.md\x60\n"
            manifest = json.loads(payload[m.MANIFEST])
            manifest["files"][name].update(sha256=m.digest(payload[name]), size=len(payload[name]))
            payload[m.MANIFEST] = json.dumps(manifest).encode()
            for n, data in payload.items():
                m.entry(target, n, data)
        with self.assertRaisesRegex(ValueError, "Unreviewed transitive dependency"):
            m.verify(buf.getvalue())

    def test_symlink(self):
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            self.fixture(root)
            p = root / "CORE/ROUTER.md"
            p.unlink()
            p.symlink_to(m.ROOT / "CORE/ROUTER.md")
            with self.assertRaisesRegex(ValueError, "Symlink forbidden"):
                m.build(root)

    def rewritten(self, extra=None, corrupt=False):
        buf = io.BytesIO()
        with zipfile.ZipFile(io.BytesIO(m.build())) as source, zipfile.ZipFile(buf, "w") as target:
            for name in source.namelist():
                data = source.read(name)
                if corrupt and name == "CORE/ROUTER.md":
                    data += b"tamper"
                m.entry(target, name, data)
            if extra:
                m.entry(target, extra, b"bad")
        return buf.getvalue()

    def test_corrupted_payload(self):
        with self.assertRaisesRegex(ValueError, "Integrity mismatch"):
            m.verify(self.rewritten(corrupt=True))

    def test_traversal_member(self):
        with self.assertRaisesRegex(ValueError, "Unexpected"):
            m.verify(self.rewritten(extra="../escape"))

if __name__ == "__main__":
    unittest.main()
