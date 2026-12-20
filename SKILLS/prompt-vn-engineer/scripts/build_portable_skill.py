#!/usr/bin/env python3
"""Build and verify a deterministic, allowlisted Prompt VN Skill Workflow ZIP (stdlib only)."""
import argparse
import csv
import hashlib
import io
import json
import posixpath
from pathlib import Path, PurePosixPath
import re
import stat
import zipfile

ROOT = Path(__file__).resolve().parents[3]
SKILL = "SKILLS/prompt-vn-engineer/"
MANIFEST = "portable-manifest.json"
CATALOG = "KNOWLEDGE_SOURCES/SKILL_CATALOG.csv"
# Audited package scope. Historical citations and external canons are not files
# to copy. Optional references are bundled but loaded only on demand.
REQUIRED = (
    SKILL + "SKILL.md",
    SKILL + "references/engineering-cycles.md",
    SKILL + "references/progress-report.md",
    SKILL + "references/nextcycle.md",
    SKILL + "references/albr.md",
    SKILL + "references/aci.md",
    SKILL + "scripts/aci_alignment.py",
    SKILL + "scripts/test_aci_alignment.py",
    SKILL + "scripts/validate_skill.py",
    SKILL + "scripts/test_validate_skill.py",
    SKILL + "scripts/build_portable_skill.py",
    SKILL + "scripts/test_portable_skill.py",
    "CORE/MASTER_PROTOCOL.md",
    "CORE/ROUTER.md",
    "CORE/AUTHORITY_AND_SSOT.md",
    CATALOG,
    "SKILLS/design-reference-to-interface/SKILL.md",
    "SKILLS/ais-improvement-cycle/SKILL.md",
    "AGENTS.md",
    "CORE/KNOWLEDGE_INGESTION.md",
    "CORE/MEMORY_AND_CONTINUITY.md",
    "CORE/QUALITY_AND_EVIDENCE.md",
    "CORE/QUESTION_ENGINE.md",
    "EVALUATIONS/BEHAVIOR_CASES.json",
    "EVALUATIONS/BEHAVIOR_CONTRACT.md",
    "EVALUATIONS/EVALUATION_STANDARD.md",
    "EVALUATIONS/SYNTHETIC_CASES.json",
    "FRAMEWORKS/ARCHITECTURE_PLAYBOOK.md",
    "FRAMEWORKS/DESIGN_CD.md",
    "FRAMEWORKS/PLUGINS_TOOLS_POLICY.md",
    "FRAMEWORKS/PROJECT_OS_01_13.md",
    "FRAMEWORKS/RESPONSIBILITY_MATRIX.md",
    "QUESTION_BANK/DEEP_DISCOVERY.md",
    "SKILLS/README.md",
    "SKILLS/architecture-review/SKILL.md",
    "SKILLS/ask-promtvn/SKILL.md",
    "SKILLS/context-handoff/SKILL.md",
    "SKILLS/design-reference-to-interface/references/PROMPT_TEMPLATES.md",
    "SKILLS/design-system-review/SKILL.md",
    "SKILLS/diagnose-rca/SKILL.md",
    "SKILLS/discovery-interview/SKILL.md",
    "SKILLS/domain-model/SKILL.md",
    "SKILLS/human-approval-wizard/SKILL.md",
    "SKILLS/implement-verified/SKILL.md",
    "SKILLS/knowledge-ingest/SKILL.md",
    "SKILLS/project-definition/SKILL.md",
    "SKILLS/project-preflight/SKILL.md",
    "SKILLS/project-retro/SKILL.md",
    "SKILLS/prompt-vn-engineer/references/design-skill-landscape.md",
    "SKILLS/prototype-decision/SKILL.md",
    "SKILLS/rea-marketing/SKILL.md",
    "SKILLS/release-check/SKILL.md",
    "SKILLS/research-with-citations/SKILL.md",
    "SKILLS/skill-evaluation/SKILL.md",
    "SKILLS/tdd-vertical-slice/SKILL.md",
    "SKILLS/to-task-cards/SKILL.md",
    "SKILLS/two-axis-review/SKILL.md",
    "SKILLS/verify-evidence/SKILL.md",
    "TEMPLATES/ADR.md",
    "TEMPLATES/API_CONTRACT.md",
    "TEMPLATES/ARCHITECTURE.md",
    "TEMPLATES/CHANGE_REQUEST.md",
    "TEMPLATES/CHECKPOINT.md",
    "TEMPLATES/DATABASE_SPEC.md",
    "TEMPLATES/DESIGN_BRIEF.md",
    "TEMPLATES/EVIDENCE_RECEIPT.json",
    "TEMPLATES/PRD.md",
    "TEMPLATES/PROJECT_BRIEF.md",
    "TEMPLATES/PROJECT_PASSPORT.yaml",
    "TEMPLATES/QA_PLAN.md",
    "TEMPLATES/RELEASE_GATE.md",
    "TEMPLATES/RETRO.md",
    "TEMPLATES/SKILL_CARD.md",
    "TEMPLATES/TASK_CARD.md",
    "tools/behavior_receipt_integrity.py",
)
OPTIONAL = (
    SKILL + "references/aci-source/MASTER_INTEGRATION_PROMPT.md",
    SKILL + "references/aci-source/ARCHITECTURE.md",
    SKILL + "references/aci-source/SKILL.md",
    SKILL + "references/aci-source/BENCHMARK.md",
    SKILL + "references/aci-source/CONTRACT_EXAMPLE.json",
    SKILL + "references/aci-source/README.md",
    SKILL + "references/ui-prompt-library.md",
    SKILL + "references/google-ai-studio-ui-design.md",
    SKILL + "references/vercel-react-audit-skills.md",
    "KNOWLEDGE_SOURCES/WEBLOVED_DESIGN_REFERENCES.md",
    "KNOWLEDGE_SOURCES/DESIGN_PATTERN_LIBRARY_v1.md",
    "KNOWLEDGE_SOURCES/WEBFORGE_DESIGN_REFERENCES.md",
    "KNOWLEDGE_SOURCES/DD_PROMPTVN_BRIDGE_v0.1.md",
    "STUDIO/ADAPTIVE_ENGINEERING_TIMELINE_v0.1.md",
    "STUDIO/engineering-timeline.mjs",
    "CORE/AIS_IMPROVEMENT_PROTOCOL.md",
    "EVALUATIONS/AIS_TOP10_IMPROVEMENT_BACKLOG.json",
    "tools/decision_frontier.py",
    "EVALUATIONS/DECISION_FRONTIER_SAMPLE.json",
)
FILES = tuple(sorted(REQUIRED + OPTIONAL))
LIMIT = 8 * 1024 * 1024

def digest(data):
    return hashlib.sha256(data).hexdigest()

def read_source(root, name):
    root = Path(root).resolve()
    p = PurePosixPath(name)
    if p.is_absolute() or ".." in p.parts or "\\" in name or name not in FILES:
        raise ValueError("Forbidden source: " + name)
    target = root
    for part in p.parts:
        target = target / part
        if target.is_symlink():
            raise ValueError("Symlink forbidden: " + name)
    if not target.is_file() or not target.resolve().is_relative_to(root):
        raise ValueError("Missing dependency: " + name)
    if target.stat().st_size > LIMIT:
        raise ValueError("Oversized dependency: " + name)
    return target.read_bytes()

def check_entrypoint(data):
    # Match the existing validator's explicit Markdown-reference contract.
    for ref in set(re.findall(r"\x60([^\x60\n]+\.md)\x60", data.decode("utf-8-sig"))):
        name = posixpath.normpath(ref if ref.startswith("CORE/") else SKILL + ref)
        if name not in FILES:
            raise ValueError("Unreviewed entrypoint dependency: " + ref)

# Source-scoped historical citations, project-local files and path examples.
# No wildcard exclusions: an additional reference must be reviewed.
NON_PORTABLE_REFS = {
    "AGENTS.md": {"PROJECT_ADAPTERS/<project>.md", "SKILLS/<skill>/SKILL.md"},
    "CORE/MEMORY_AND_CONTINUITY.md": {"PROJECT.md", "GLOSSARY.md", "context/STATUS.md"},
    "FRAMEWORKS/PROJECT_OS_01_13.md": {"PROJECT_OS_MASTER_v1.0.md",
                                      "TPSCH_ENGINEERING_DIALOGUE_LOG.md"},
    "FRAMEWORKS/RESPONSIBILITY_MATRIX.md": {"WHAM-PROJECT-RULES.md"},
    "SKILLS/README.md": {"SKILL.md"},
    "CORE/MASTER_PROTOCOL.md": frozenset((
        "MATS-UNIVERSAL-PROJECT-RULES.md", "WHAM-PROJECT-RULES.md",
        "VHM_SEARCH_RULES (1).md", "SQVMCP_...md",
        "PROJECT_OS_MASTER_v1.0.md", "TOP100_RULES.md",
        "README.md", "AGENTS.md", "SCOPE.md",
    ))
}
SKILL_ENTRY = re.compile(r"SKILLS/([a-z0-9-]+)/SKILL\.md")
ROOT_PREFIXES = ("CORE/", "SKILLS/", "KNOWLEDGE_SOURCES/",
                 "STUDIO/", "EVALUATIONS/", "tools/", "TEMPLATES/",
                 "FRAMEWORKS/", "QUESTION_BANK/")
# This is a bounded explicit-reference audit, not inference of prose or code imports.
FILE_REF = re.compile(r"\x60([^\x60\n]+\.(?:md|json|mjs|py|csv|ya?ml))\x60", re.I)
LINK_REF = re.compile(r"\]\(([^)\s]+\.(?:md|json|mjs|py|csv|ya?ml)(?:#[^)\s]*)?)\)", re.I)

def check_transitive_refs(payload):
    for source, data in sorted(payload.items()):
        if not source.endswith(".md"):
            continue
        text = data.decode("utf-8-sig")
        refs = {(ref, True) for ref in FILE_REF.findall(text)}
        refs.update((ref, False) for ref in LINK_REF.findall(text))
        for ref, inline in sorted(refs):
            if ref.startswith(("https://", "http://")):
                continue
            path = ref.split("#", 1)[0]
            if path in NON_PORTABLE_REFS.get(source, ()):
                continue
            if path.startswith("/") or "\\" in path or ":" in path:
                raise ValueError("Unsafe portable reference: " + source + " -> " + ref)
            root_relative = inline and (
                path.startswith(ROOT_PREFIXES)
                or (path == "AGENTS.md" and SKILL_ENTRY.fullmatch(source))
            )
            target = posixpath.normpath(path if root_relative
                                        else posixpath.join(posixpath.dirname(source), path))
            if target not in payload:
                raise ValueError("Unreviewed transitive dependency: " + source + " -> " + ref)

def check_library(payload):
    skills = {}
    for path, data in payload.items():
        match = SKILL_ENTRY.fullmatch(path)
        if match:
            slug = match[1]
            header = data.decode("utf-8-sig").split("---", 2)
            if len(header) != 3 or header[0] or not re.search(
                rf"^name:[ \t]*{re.escape(slug)}[ \t]*$", header[1], re.M
            ) or not re.search(r"^description:[ \t]*\S", header[1], re.M):
                raise ValueError("Invalid skill metadata: " + path)
            skills[slug] = path

    rows = list(csv.DictReader(io.StringIO(payload[CATALOG].decode("utf-8-sig"))))
    if (len(rows) != len(skills)
        or {row.get("Skill"): row.get("Path") for row in rows} != skills
        or any(not row.get("Status") or not row.get("Description") for row in rows)):
        raise ValueError("Skill catalog does not match packaged entrypoints")

    router = payload["CORE/ROUTER.md"].decode("utf-8-sig")
    routes = router.partition("## Режимы намерения")[2].partition("\n## ")[0]
    count = 0
    for line in routes.splitlines():
        if not line.startswith("|") or line.startswith(("|---", "| Намерение")):
            continue
        cells = line.strip("|").split("|")
        if len(cells) != 3:
            raise ValueError("Invalid CORE Router row: " + line)
        primary, secondary = (cell.strip() for cell in cells[1:])
        for slug in [primary, *(item.strip() for item in secondary.split(","))]:
            if slug not in skills:
                raise ValueError("Unknown CORE Router skill: " + slug)
        count += 1
    if not count:
        raise ValueError("Missing CORE Router intent routes")


def entry(z, name, data):
    info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.external_attr = (stat.S_IFREG | 0o644) << 16
    z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)

def build(root=ROOT):
    root = Path(root)
    payload = {name: read_source(root, name) for name in FILES}
    source_skills = {path.relative_to(root).as_posix()
                     for path in (Path(root) / "SKILLS").glob("*/SKILL.md")}
    if source_skills != {name for name in FILES if SKILL_ENTRY.fullmatch(name)}:
        raise ValueError("Source skill entrypoints do not match the portable allowlist")
    check_library(payload)
    check_entrypoint(payload[SKILL + "SKILL.md"])
    check_transitive_refs(payload)
    manifest = {"schema": "promptvn.portable-skill.v1",
                "files": {name: {"sha256": digest(data), "size": len(data),
                                 "role": "required" if name in REQUIRED else "optional"}
                          for name, data in payload.items()}}
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w") as z:
        for name, data in payload.items():
            entry(z, name, data)
        entry(z, MANIFEST, (json.dumps(manifest, sort_keys=True, indent=2) + "\n").encode())
    result = buf.getvalue()
    verify(result)
    return result

def verify(archive):
    with zipfile.ZipFile(io.BytesIO(archive)) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        if len(names) != len(set(names)) or set(names) != set(FILES) | {MANIFEST}:
            raise ValueError("Unexpected, duplicate or missing ZIP member")
        for i in infos:
            if i.file_size > LIMIT or i.is_dir() or stat.S_IFMT(i.external_attr >> 16) != stat.S_IFREG:
                raise ValueError("Unsafe ZIP member: " + i.filename)
        manifest = json.loads(z.read(MANIFEST))
        if manifest.get("schema") != "promptvn.portable-skill.v1" or set(manifest.get("files", {})) != set(FILES):
            raise ValueError("Invalid manifest")
        for name in FILES:
            data = z.read(name)
            expected = {"sha256": digest(data), "size": len(data),
                        "role": "required" if name in REQUIRED else "optional"}
            if manifest["files"][name] != expected:
                raise ValueError("Integrity mismatch: " + name)
        check_entrypoint(z.read(SKILL + "SKILL.md"))
        payload = {name: z.read(name) for name in FILES}
        check_library(payload)
        check_transitive_refs(payload)
    return manifest

def main():
    p = argparse.ArgumentParser(description=__doc__)
    sub = p.add_subparsers(dest="command", required=True)
    b = sub.add_parser("build")
    b.add_argument("output", type=Path)
    b.add_argument("--root", type=Path, default=ROOT)
    v = sub.add_parser("verify")
    v.add_argument("archive", type=Path)
    args = p.parse_args()
    if args.command == "build":
        data = build(args.root)
        with args.output.open("xb") as f:
            f.write(data)
    else:
        data = args.archive.read_bytes()
        verify(data)
    print("PASS portable skill:", digest(data), len(FILES), "files")

if __name__ == "__main__":
    main()
