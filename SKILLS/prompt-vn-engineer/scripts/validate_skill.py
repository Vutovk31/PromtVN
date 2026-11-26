#!/usr/bin/env python3
"""Validate the Prompt VN skill package using only Python stdlib. No network or writes."""
from pathlib import Path
import csv
import re
import sys

ROOT = Path(__file__).resolve().parents[3]
SKILL = ROOT / "SKILLS/prompt-vn-engineer/SKILL.md"
CATALOG = ROOT / "KNOWLEDGE_SOURCES/SKILL_CATALOG.csv"
REFS = ["engineering-cycles.md", "progress-report.md"]

def validate():
    errors = []
    if not SKILL.is_file():
        return ["SKILL.md missing"]
    body = SKILL.read_text(encoding="utf-8-sig")
    match = re.match(r"\A---\s*\n(.*?)\n---\s*\n", body, re.S)
    if not match:
        errors.append("Missing YAML frontmatter")
    else:
        header = match.group(1)
        name = re.search(r"^name:\s*(.+)$", header, re.M)
        desc = re.search(r"^description:\s*(.+)$", header, re.M)
        if not name or name.group(1).strip() != "prompt-vn-engineer":
            errors.append("Incorrect name")
        if not desc or len(desc.group(1).strip()) < 50:
            errors.append("Description missing or too short")
        if name and not re.fullmatch(r"[a-z0-9-]{1,64}", name.group(1).strip()):
            errors.append("Invalid skill name")
    for file in REFS:
        if not (SKILL.parent / "references" / file).is_file():
            errors.append("Missing reference: " + file)
    if not CATALOG.is_file():
        errors.append("Skill catalog missing")
    else:
        with CATALOG.open(encoding="utf-8-sig", newline="") as handle:
            rows = list(csv.DictReader(handle))
        matches = [r for r in rows if r.get("Skill") == "prompt-vn-engineer"]
        if len(matches) != 1:
            errors.append("Expected exactly one skill catalog entry")
        elif matches[0].get("Path") != "SKILLS/prompt-vn-engineer/SKILL.md":
            errors.append("Incorrect catalog path")
    # Validate every explicit Markdown dependency in the skill entrypoint.
    # Root-relative CORE paths and skill-relative references share one repo root.
    for ref in sorted(set(re.findall(r"`([^\x60\n]+\.md)`", body))):
        base = ROOT if ref.startswith("CORE/") else SKILL.parent
        target = (base / ref).resolve()
        if not target.is_relative_to(ROOT.resolve()):
            errors.append("Dependency escapes repository: " + ref)
        elif not target.is_file():
            errors.append("Missing skill dependency: " + ref)
    for phrase in ["RESTORE", "ROUTE", "PLAN", "EXECUTE", "VERIFY", "RECORD"]:
        if phrase not in body:
            errors.append("Missing workflow stage: " + phrase)
    return errors

if __name__ == "__main__":
    failures = validate()
    if failures:
        for failure in failures:
            print("FAIL:", failure)
        sys.exit(1)
    print("PASS: skill metadata, references, catalog and workflow structure")
