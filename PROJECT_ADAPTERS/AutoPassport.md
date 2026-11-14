# Project adapter: AutoPassport

**Canon pointer / source:** Vutovk31/AutoPas
**Status:** SOURCE-RECOVERED / proposed portable adaptation. Live state UNKNOWN until checked.

## Rules and boundaries

The product is a trustworthy car history: vehicle → mileage → service/document draft → explicit owner confirmation → public passport/report. AI/OCR must not write directly into confirmed history. `main` is canonical integrator branch, agent branches require exact diff/tests/handoff; historical APv1 is archive. Mobile-first; iPhone HTTPS, Android packaging, production persistence and actual owner E2E cannot be inferred from README. Pilot: user adds a car, adds an unconfirmed service record, reviews and confirms it, then sees correct history. Evidence: current SHA, backend state, UI screenshot, restart persistence and owner acceptance. No extra marketplaces/ELM327 integrations without scope decision.

## Mandatory check before work

Identify current repo/branch/SHA, active owner gates, actual runtime and latest evidence; if any unavailable, mark UNKNOWN. This adapter NEVER authorizes a mutation or overrides current canonical contract.
