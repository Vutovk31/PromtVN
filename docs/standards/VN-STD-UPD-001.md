# VN-STD-UPD-001 — In-place Update & State Preservation
Status: PROPOSED / NOT IMPLEMENTED
Date: 2026-12-27

## Goal
Every Prompt VN-managed application should expose an intelligible **Check for updates** action in Settings without losing user data. The action must not falsely imply that an arbitrary ZIP can self-install on every platform.

## Non-negotiable acceptance
1. Display current version, available version, update source, channel, release notes and verification state.
2. Use approved release manifests, pinned HTTPS origin, SHA256 and preferably publisher signatures; reject unsigned/untrusted code.
3. Back up settings and user data before update. Preserve identities, storage keys, permissions, history and active tasks when the platform allows; never silently migrate or resume jobs.
4. Use atomic replacement or staged activation with health checks and rollback.
5. Surface failures and a manual fallback, with explicit consent for destructive or privileged operations.
6. Test update, downgrade policy, rollback, failed download, corrupt ZIP, interrupted migration, different extension ID and settings recovery.
7. Separate SOURCE, INSTALL and QA artifacts; do not expose private credentials or runtime in a public release.
8. Declare platform-specific limitations. Chrome/Chromium MV3 extensions cannot simply replace their own installed code from an arbitrary ZIP. Use an authorized distribution/update channel or explicit guided installation; never simulate success.
9. Windows desktop software may implement a signed updater with staged binaries and a separately executed helper.
10. A static GitHub Pages application may check for updates and download verified packages but cannot modify local installations without user permission and a suitable installer.

## Adoption gate
This is a specification only. Do not mark UPD-001 IMPLEMENTED until a representative extension and a desktop application pass evidence-backed update tests.

## Scope
Apply to new projects and existing products only when maintenance is approved; no bulk modification of frozen projects.
