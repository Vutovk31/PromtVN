# CD / Reusable prompts — original Prompt VN adaptations
Use with `../SKILL.md`. These are instructions for a designer/engineer, not claims that any external UI tools are installed.

## 1. Video or screenshot forensic breakdown
Analyze the supplied source only to the extent actually visible. Identify scene-by-scene layout, typography, layers, state transitions, scroll/hover/touch behavior and timing. Label each field OBSERVED / INFERRED / UNKNOWN. Produce a source manifest and map it to existing CD-P patterns. Do not infer original source code or licensing.

## 2. Pattern selection
Given the user job, product stack, current DESIGN.md, accessibility constraints and performance budget, compare at most three existing CD-P patterns. Choose one primary and optionally one supporting pattern. State why alternatives are rejected, and provide rollback.

## 3. Build-ready specification
For selected CD-P ID, output semantic DOM structure, component boundaries, design tokens, interaction state diagram, mobile layout, keyboard/touch handling, reduced-motion and static fallbacks, performance assumptions, tests and success criteria. Preserve the existing app's business logic and functional user journey.

## 4. Narrow implementation
Implement only the approved vertical slice on a reversible branch. Reuse existing components. Do not install GSAP/Three.js just because a reference uses motion; justify dependencies and licensing. Ensure all controls work with realistic data and handle errors.

## 5. Browser QA and design acceptance
Run relevant existing tests, then verify desktop/mobile, keyboard, touch where possible, focus, reduced motion, no overflow, empty/error/loading, and core CTA. Record actual evidence and environment, not invented PASS. Distinguish SOURCE_ONLY, UNIT_PASS, BROWSER_PASS and OWNER_ACCEPTED.

## 6. Improvement / memory capture
After verification, write a concise design decision and reusable lesson: pattern ID, what worked, failed assumptions, measured regressions, source, SHA, screenshot/test links and approved scope. Update the existing knowledge index/checkpoint only; do not duplicate canonical rules or self-modify production.
