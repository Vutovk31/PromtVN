"""Read-only stdio binding for a trusted, unpacked Prompt VN Skill and one ACI case.

Start with python -IB INTEGRATIONS/prompt_vn_mcp.py /absolute/path/to/gs01.json.
The operator controls the trusted profile and installation. No paths, revisions,
permissions or commands are accepted through MCP. No project state is written.
"""
import argparse
import io
import sys
import zipfile
from pathlib import Path
from typing import Any

from mcp.server.fastmcp import FastMCP
from mcp.types import ToolAnnotations

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "SKILLS/prompt-vn-engineer/scripts"))
import aci_alignment as aci
import build_portable_skill as portable

GUIDES = {
    "master": "CORE/MASTER_PROTOCOL.md",
    "router": "CORE/ROUTER.md",
    "skill": portable.SKILL + "SKILL.md",
    "nextcycle": portable.SKILL + "references/nextcycle.md",
    "progress": portable.SKILL + "references/progress-report.md",
}


def setup(profile_path):
    profile = aci.load(profile_path)
    revision = profile["source_revision"]
    aci.require(aci.REV.fullmatch(revision), "UNKNOWN_SOURCE_REVISION")
    # Rebuild once with the original allowlist and verifier. Pin the content
    # manifest to avoid relying on platform-specific DEFLATE output.
    with zipfile.ZipFile(io.BytesIO(portable.build(ROOT))) as z:
        aci.require(aci.digest(z.read(portable.MANIFEST)) == profile["manifest_sha256"], "SKILL_DRIFT")
        guides = {name: z.read(path).decode("utf-8") for name, path in GUIDES.items()}

    case = profile_path.resolve(strict=True).parent / "case"

    def check_pin():
        aci.require(not case.is_symlink(), "INVALID_CASE")
        aci.require(aci.safe_artifact(case, "base.json") == profile["baseline_sha256"], "INTENT_DRIFT")

    check_pin()
    baseline = aci.load(case / "base.json")
    aci.validate_baseline(baseline)
    check_pin()

    server = FastMCP("prompt-vn", log_level="ERROR",
                     instructions="Local read-only ACI review. A valid digest grants no approval.")

    def register(key, text):
        @server.resource("promptvn://guidance/" + key, name=key, mime_type="text/markdown")
        def read_guide() -> str:
            return text

    for key, text in guides.items():
        register(key, text)

    hints = ToolAnnotations(readOnlyHint=True, destructiveHint=False,
                            idempotentHint=True, openWorldHint=False)

    @server.tool(structured_output=True, annotations=hints)
    def verify_checkpoint() -> dict[str, Any]:
        """Recheck this session's ACI case against pinned intent, revision and local evidence."""
        try:
            check_pin()
            aci.safe_artifact(case, "candidate.json")
            candidate = aci.load(case / "candidate.json")
            report = aci.evaluate(baseline, candidate, case, revision)
        except (OSError, ValueError, RecursionError, TypeError):
            raise ValueError("INVALID_LOCAL_CASE") from None
        return {"project_id": baseline["project_id"], "source_revision": revision,
                "task_id": candidate["task"]["id"] if not report["errors"] else None,
                "report": report}

    return server


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", type=Path)
    try:
        server = setup(parser.parse_args().profile)
    except (OSError, KeyError, ValueError, TypeError, RecursionError, zipfile.BadZipFile):
        sys.exit("INVALID_LOCAL_PROFILE")
    server.run(transport="stdio")
