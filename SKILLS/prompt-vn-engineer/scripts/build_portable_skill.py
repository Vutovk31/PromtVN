#!/usr/bin/env python3
"""Build and verify a deterministic, allowlisted Prompt VN Engineer ZIP (stdlib only)."""
import argparse
import hashlib
import io
import json
from pathlib import Path, PurePosixPath
import re
import stat
import zipfile

ROOT = Path(__file__).resolve().parents[3]
SKILL = "SKILLS/prompt-vn-engineer/"
MANIFEST = "portable-manifest.json"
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
    "KNOWLEDGE_SOURCES/SKILL_CATALOG.csv",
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
    "SKILLS/design-reference-to-interface/SKILL.md",
    "SKILLS/ais-improvement-cycle/SKILL.md",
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
    import posixpath
    for ref in set(re.findall(r"\x60([^\x60\n]+\.md)\x60", data.decode("utf-8-sig"))):
        name = posixpath.normpath(ref if ref.startswith("CORE/") else SKILL + ref)
        if name not in FILES:
            raise ValueError("Unreviewed entrypoint dependency: " + ref)

# Exact historical citations in MASTER_PROTOCOL are not portable dependencies.
# No wildcard exclusions: an additional reference must be reviewed.
HISTORICAL_REFS = {
    "CORE/MASTER_PROTOCOL.md": frozenset((
        "MATS-UNIVERSAL-PROJECT-RULES.md", "WHAM-PROJECT-RULES.md",
        "VHM_SEARCH_RULES (1).md", "SQVMCP_...md",
        "PROJECT_OS_MASTER_v1.0.md", "TOP100_RULES.md",
        "README.md", "AGENTS.md", "SCOPE.md",
    ))
}
ROOT_PREFIXES = ("CORE/", "SKILLS/", "KNOWLEDGE_SOURCES/",
                 "STUDIO/", "EVALUATIONS/", "tools/")
# This is a bounded explicit-reference audit, not inference of prose or code imports.
FILE_REF = re.compile(r"\x60([^\x60\n]+\.(?:md|json|mjs|py|csv))\x60", re.I)
LINK_REF = re.compile(r"\]\(([^)\s]+\.(?:md|json|mjs|py|csv)(?:#[^)\s]*)?)\)", re.I)

def check_transitive_refs(payload):
    import posixpath
    for source, data in sorted(payload.items()):
        if not source.endswith(".md"):
            continue
        text = data.decode("utf-8-sig")
        for ref in sorted(set(FILE_REF.findall(text) + LINK_REF.findall(text))):
            if ref.startswith(("https://", "http://")):
                continue
            path = ref.split("#", 1)[0]
            if path in HISTORICAL_REFS.get(source, ()):
                continue
            if path.startswith("/") or "\\" in path or ":" in path:
                raise ValueError("Unsafe portable reference: " + source + " -> " + ref)
            target = posixpath.normpath(path if path.startswith(ROOT_PREFIXES)
                                       else posixpath.join(posixpath.dirname(source), path))
            if target not in payload:
                raise ValueError("Unreviewed transitive dependency: " + source + " -> " + ref)

def entry(z, name, data):
    info = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.external_attr = (stat.S_IFREG | 0o644) << 16
    z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)

def build(root=ROOT):
    payload = {name: read_source(root, name) for name in FILES}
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
        check_transitive_refs({name: z.read(name) for name in FILES})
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
