# Google AI Studio — eight UI-design practices (curated, 2026-11-21)

**Primary source:** https://aistudio.google.com/learn/ai-ui-design-google-ai-studio
**Verification:** official Google page URL confirmed; page body is iframe/JS rendered and not directly extractable by our web reader. Eight headings and explanatory detail cross-checked against a third-party traditional-Chinese mirror https://aistudio.gh.miniasp.com/learn/ai-ui-design-google-ai-studio/ and independent Russian commentary https://vorobeoffai.ru/blog/google-ai-studio-ui-design/. Treat mirrored text as secondary, not official primary text. Do not copy full proprietary prose.

## Eight methods and Prompt VN adaptations
1. **Reference screenshots and style extraction** — convert approved screenshots into tokens: approximate HEX palette, typography scale, card/border style, spacing, visual mood. Avoid cloning copyrighted layouts.
2. **Consistent generated imagery** — plan image inventory with shared art direction; use authorized image generation only after pricing/licensing review; avoid generic placeholders.
3. **Targeted image editing** — replace/refine individual assets without regenerating working application.
4. **Typography via Google Fonts** — evaluate readable type families, hierarchy and real font rendering; load only needed weights and check licensing/performance.
5. **Design Variations** — create 2–3 reversible visual candidates while preserving content, forms and behavior; compare against approved design system before adoption.
6. **Element-level spacing and style** — inspect actual DOM and tune spacing, dimensions, borders, colors with explicit design tokens; verify on mobile.
7. **Annotation-driven changes** — annotate the exact element and requested change; record before/after and prevent accidental changes outside target.
8. **Gallery remix / patterns** — study working app patterns, adapt structure and interaction to project; do not assume gallery assets or code are licensed for redistribution.

## Prompt VN design workflow
1. RESTORE project style, functional behavior and acceptance baseline.
2. EXTRACT references into a design decision record: palette, type scale, spacing, grid, motion and component states.
3. PLAN visual alternatives, preserving approved brand and interaction logic; propose up to three if design direction is unsettled.
4. IMPLEMENT only selected design in existing stack; keep changes reversible and isolated.
5. VERIFY desktop + mobile Safari, contrast, keyboard, reduced motion, loading states, responsive overflow, performance, regression of forms and actions.
6. RECORD source links, design tokens, changes, evidence, rejected alternatives and rollback in existing checkpoint.

## Reusable original prompt templates (adapted, not verbatim Google prompts)

**Design extraction:** "Analyze the supplied interface references. Produce a compact design specification with approximate HEX colors, typography scale, spacing grid, corner and border treatments, component states, and overall visual direction. Distinguish observed details from assumptions. Do not reproduce third-party assets."

**Variation:** "Create three reversible design directions for the existing page while preserving every functional interaction and content block. For each, provide design tokens, a mobile-first layout plan, accessibility trade-offs, and acceptance criteria. Do not implement until a direction is selected."

**Pixel refinement:** "Review the current rendered interface and identify five highest-impact spacing, alignment, typography and contrast defects. Suggest exact CSS/token changes scoped to specific elements; preserve behavior, validate iPhone Safari and reduced-motion mode."

**Visual acceptance:** "Compare implemented UI with the approved design specification and test key user flows. Report observed PASS/FAIL/NOT_RUN with evidence. Do not claim visual parity or production readiness without browser verification."

## Tool boundary
Google AI Studio's Edit, Annotate, Design Variations and Gallery are **Google-specific product features**, not native Prompt VN functions. Prompt VN can adopt their methodology without claiming these tools are installed or connected. Avoid automatic paid API usage and unapproved image generation.
