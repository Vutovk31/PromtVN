# PV-00-009 — authorized tools and actual access (2026-11-21)

## Verified boundary
- The assistant session has a connected GitHub tool which has successfully read and committed files to `Vutovk31/PromtVN` on `engineering/collab-optimistic-v1`. Evidence: commits `87580aa0efcbf8ccdc0658b5a3f33a46a0f1558c`, `8e7c003453bb6e10e3475bcf0f0c8644004c1659`, `8febf82cc4e95e5fa78db7ee2f7f4378b228d359`.
- GitHub Actions can execute repository CI: prior SHA `d12fabaef964fe9a342e52bfaf182ef89e621cc6` passed run #44917465200.
- The Studio HTML is a local-only configuration and simulation interface, per README. **No authenticated executor, GitHub token, server API, production deploy, or durable real execution receipt was verified inside the product.**
- Tool availability in ChatGPT does not imply tool availability in Prompt VN runtime. No credentials or permission grants are copied into the repo.

## Operation and permission matrix
| Operation | Assistant environment (observed) | Prompt VN local Studio | Required gate |
|---|---|---|---|
| Read repo files | GitHub connector works | NOT_CONNECTED | Explicit adapter discovery and read scope |
| Write to engineering branch | GitHub connector works | NOT_CONNECTED | Scoped credential, dry-run, owner policy, receipt |
| Edit local graph | N/A | AVAILABLE, local state only | Local validation |
| Simulate plan | N/A | AVAILABLE, SIMULATION_ONLY | No claims of real execution |
| Merge to main | Not authorized by owner | DENIED | Separate owner approval |
| Production deploy | Not authorized | DENIED | Separate owner approval and release gate |

## Implemented safeguard
- `STUDIO/execution-capabilities.json`: explicit fail-closed static local runtime policy. It **does not** add an executor or confer access.
- `STUDIO/execution-capabilities.test.mjs`: checks no external operation is marked AVAILABLE, no runtime executor/write/receipt is falsely advertised, merge/deploy are DENIED, and simulation receipts are labeled.
- `.github/workflows/studio-unit.yml`: runs the test on every push to engineering branch.
- Current CI result on new code: **NOT_VERIFIED** until exact-SHA run concludes. Prior green CI is not reused as proof.

## Next and rollback
- PV-00-009 matrix and guard implementation completed, pending CI verification. NEXT: PV-00-010 target installation method and clean-checkout smoke; then B-01 canonical binding and B-02 real export verification.
- Revert the three commits above and this document/checkpoint to roll back. Main remains unchanged.
