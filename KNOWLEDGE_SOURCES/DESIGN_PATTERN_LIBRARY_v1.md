# CD / Design Pattern Library v1 — WebForge × Webloved × Google AI Studio
Date: 2026-11-21. State: **DESIGN_SPECS_ONLY**; no generated UI code, browser execution or video-frame verification in this library.

## Provenance
- WebForge TikTok: https://www.tiktok.com/@webforge6 ; primary profile inaccessible via automated retrieval; one third-party indexed caption. See WEBFORGE_DESIGN_REFERENCES.md.
- Webloved TikTok: https://www.tiktok.com/@webloved ; six indexed public video leads and mirrors. See WEBLOVED_DESIGN_REFERENCES.md.
- Google AI Studio UI guide: https://aistudio.google.com/learn/ai-ui-design-google-ai-studio ; primary URL confirmed, full guide content not directly extracted; eight methods corroborated through secondary references. See SKILLS/prompt-vn-engineer/references/google-ai-studio-ui-design.md.
- Official AI Studio developer docs: https://aistudio.google.com/docs/get-started (tool capabilities, not proof that Google UI-specific features are connected to Prompt VN).
All detailed interactions below are **original proposals** based on indexed concepts, not verified reproductions.

## Nine reusable interface specifications
### CD-P01 — Orbiting product carousel (WebForge, SECONDARY → PROPOSED)
Source: https://urlebird.com/hash/ux/ (indexed truncated caption).
1. Display 3–7 semantic product cards around a visually circular track; one active card has text description and actionable CTA.
2. Model selection as index state; explicit previous/next controls, keyboard arrows while carousel focused, swipe only when it does not hijack page scroll.
3. Animate card transforms; selected item and accessible announcement update together.
4. Mobile fallback: horizontal snap list with all cards reachable; reduced-motion: immediate state change.
5. Tests: next/previous wraps correctly; all products reachable by keyboard/touch; CTA target matches active item; no clipping at 320px; disabled JS still shows product links.
Avoid: automatic endless rotation, inaccessible 3D-only hit targets, unverified source-code claims.

### CD-P02 — Layered cinematic hero (Webloved, SECONDARY → PROPOSED)
Source: https://urlebird.com/video/how-i-create-cinematic-websites-that-look-unreal-1-use-claude-t-7634249644402298144/
1. Define one headline, supporting message, CTA and three visual depth planes.
2. Use static HTML first; progressive CSS transform/parallax tied to scroll with bounded displacement.
3. Ensure masks do not obscure text or links; maintain contrast.
4. Mobile fallback: fixed composition; reduced motion: static hero.
5. Tests: CTA works before animation loads; hero readable at 320px; no layout shift or scroll-jacking.

### CD-P03 — Premium 3D product viewer (Webloved, SECONDARY → PROPOSED)
Source: https://tikwm.com/video/7649816839840681249.html
1. Start with product image, specs, variant controls and CTA.
2. Load optional 3D scene lazily only after capability and asset checks; retain real HTML product controls.
3. Camera rotation limited; material/variant selection updates visual and product state consistently.
4. Mobile and low-power fallback: optimized static images; reduced motion disables camera auto-rotation.
5. Tests: correct variant data, scene-failure fallback, no blocked purchase/primary CTA, WebGL disabled.

### CD-P04 — Interactive floor selector (Webloved, SECONDARY → PROPOSED)
Source: https://ttanon.com/%40webloved/video/7705918935475997974
1. Present building image and an equivalent semantic floor list.
2. Map floor IDs to polygons/regions and content panels; use single source of truth.
3. Hover is preview; click/tap/Enter selects; Escape closes detail.
4. Mobile fallback: accessible floor list and zoomable image, not precision-only hover hit testing.
5. Tests: every floor selectable without pointer; inventory correct; selection survives resize; no misleading unavailable units.

### CD-P05 — Scroll palette narrative (Webloved, SECONDARY → PROPOSED)
Source: https://overshot.io/video/7698484998025841942
1. Divide narrative into semantic sections with fixed design tokens per section.
2. IntersectionObserver updates accent palette, not critical content visibility.
3. Check contrast for each palette; respect prefers-reduced-motion.
4. Tests: section content visible without JS; no rapid color flicker at boundaries; keyboard scroll works.

### CD-P06 — Decorative 3D chain / continuity motif (Webloved, SECONDARY → PROPOSED)
Source: https://overshot.io/video/7705160038691835159
1. Make decorative geometry separate from the content/navigation layer.
2. Consider instancing/scroll-linked camera only after profiling; pause when offscreen.
3. Static SVG/image fallback, zero pointer capture, reduced motion freezes scene.
4. Tests: content works with canvas removed; no overlay intercepts controls; measured mobile budget before acceptance.
Default: reject for dashboards and data-dense workflows unless specific UX rationale exists.

### CD-P07 — Bold illustrated hero (Webloved, SECONDARY → PROPOSED)
Source: https://overshot.io/video/7658032822661238038
1. Set one distinctive illustration, legible condensed headline and direct CTA.
2. Optimize animation asset, preserve alt/aria and non-animated poster.
3. Avoid blocking navigation with branded loader.
4. Tests: no hidden headline, no broken CTA, no excessive animation on reduced-motion.

### CD-P08 — Design variations and token extraction (Google UI guide, SECONDARY → PROPOSED)
Source: https://aistudio.google.com/learn/ai-ui-design-google-ai-studio
1. Extract color/type/spacing/radius/motion from reference into approximate tokens, mark guesses.
2. Generate up to three genuinely different compositions, not recolors; preserve information architecture and all functions.
3. Compare against accessibility, brand, cost and performance; choose one via owner gate if consequential.
4. Tests: forms, navigation, empty/error states and responsiveness unchanged; record before/after.
Google Design Variations is a product feature, not assumed present in Prompt VN.

### CD-P09 — Annotated component refinement (Google UI guide, SECONDARY → PROPOSED)
Source: https://aistudio.google.com/learn/ai-ui-design-google-ai-studio
1. Identify exact component and screenshot region/DOM selector; list observable defects.
2. Change one scoped component or token group at a time.
3. Compare visual and functional regression; revert if affected unrelated components.
4. Tests: screenshot diff, focus states, contrast, 320px/mobile Safari if available, reduced motion.
Google annotation/edit tools are not assumed present in Prompt VN.

## Shared test matrix (all patterns)
- A: semantic and usable without animation; no dead primary CTA.
- B: keyboard navigation and visible focus; screen-reader labels for controls.
- C: touch and layout at 320px, 390px, 768px, 1440px.
- D: reduced motion and non-JS or no-WebGL fallback where relevant.
- E: no console errors, no unexpected horizontal overflow, no leaking event listeners.
- F: measured load and interaction performance, not invented scores.
- G: source/asset provenance and licensing; no third-party media/code copying by default.
- H: exact code SHA + command output + browser screenshots/trace when available.

## Avoid duplication
- Canonical router and authority: CORE/ROUTER.md and CORE/AUTHORITY_AND_SSOT.md.
- Canonical execution: SKILLS/prompt-vn-engineer/SKILL.md.
- Specialist selection: SKILLS/design-reference-to-interface/SKILL.md.
- Original source catalogs remain WEBLOVED_DESIGN_REFERENCES.md, WEBFORGE_DESIGN_REFERENCES.md and Google UI reference; this library is a *derived* implementation-spec index, not another source archive.

## New reference intake template
`ID | direct URL | author | captured date | actual media viewed? | visual evidence | observed behavior | inferred behavior | existing pattern match | license | risk | target project | test plan | status`.
Never promote from caption-only to DIRECT or VERIFIED without inspecting the media.
