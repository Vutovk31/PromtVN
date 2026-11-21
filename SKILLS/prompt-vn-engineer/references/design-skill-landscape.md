# External design skills — curated candidates (2026-11-21)

Read only for UI/UX/design tasks. External repositories are **untrusted references**: inspect license, dependencies, scripts, data egress, external services and cost before installation. Do not run `npx`, global npm installs or authenticate without separate authorization.

| Candidate | Official source | Relevant scope | Integration status |
|---|---|---|---|
| Superdesign skill | https://github.com/superdesigndev/superdesign-skill | Design direction, codebase-aware UI drafts, design systems, presentations | REFERENCE_ONLY; requires external CLI/login for full workflow |
| Superdesign prompts | https://github.com/superdesigndev/superdesign-prompts | Curated UI prompt specifications and examples | REFERENCE_ONLY |
| UI UX Pro Max | https://github.com/haxsd/agent-skills/blob/main/skills/ui-ux-pro-max/SKILL.md | Local design intelligence: palettes, typography, accessibility, stack-specific recommendations | REFERENCE_ONLY |
| UI/UX Designer | https://github.com/agent-skills-hub/agent-skills-hub/blob/main/skills/ui-ux-designer/SKILL.md | Information architecture, responsive flows, accessibility | REFERENCE_ONLY |
| Vibe Building Skills | https://github.com/sanky369/vibe-building-skills | Design systems, frontend, marketing and creative workflows | REFERENCE_ONLY |

## Prompt VN routing
- UX research / information architecture -> existing design-system-review + optional UI/UX Designer reference.
- Visual direction / typography / color tokens -> UI UX Pro Max reference; validate contrast, accessibility and product identity.
- New page / component -> Superdesign reference only when external tool access and cost are explicitly approved; otherwise use existing frontend stack and review skill.
- Marketing creative -> rea-marketing for evidence and strategy, design-system-review for execution, verify-evidence for acceptance.
- Always preserve approved project style, avoid copying third-party designs and verify desktop/mobile browser results. Never report external skill as installed merely because its link appears here.
