# Equipment update checkpoint - 2026-11-30

The repeatable updater is implemented and a real import advanced PF2e 8.5.0 to
8.7.2: 136 items added (including 47 Feybound entries), none removed, nine
changed and four added material grades. Tests and the production/PWA build
passed; an already-current rerun preserved all data/report hashes and skipped
rebuilding. See the [dated evidence](docs/verification/2026-11-30-equipment-update.md)
and [update directions](UPDATING-PF2E.md). The OpenSpec change is
repeatable-equipment-updates. No helper was used. Robert subsequently confirmed
the local check was good and authorized finalizing, pushing and publishing.

Resume by inspecting Git on main (base HEAD 4943035), the pending updater/data
diff and prior workflow documentation edits; preserve attachments and all
existing work. The completed change is archived under
openspec/changes/archive/2026-11-30-repeatable-equipment-updates, with its main
equipment-updates spec synced. Verify actual source/website branch state for
the release outcome rather than treating this pre-release checkpoint as proof
of publication. Submodule access works with authorized tool access;
its clean checkout is now 42040d8. The build's large-chunk warning remains and
there was no phone/browser acceptance test. Failed or interrupted update state
blocks npm deployment until investigated and successfully revalidated.

- Quick check: npm run check:pf2e; update: npm run update:pf2e.
- Local full report: .pf2e-update-report.json (ignored, not published).
- User preference: Sol / Medium; ask and justify before starting any helper.

## History: Workflow adoption checkpoint - 2026-11-30

The OpenSpec/Superpowers workflow is adapted in project instructions, supported
OpenSpec configuration and contributor docs. Work began on main at 4943035;
the only initial untracked paths were .codex-attachments/ and
.codex-remote-attachments/, which were preserved. The adoption is uncommitted
and unpublished; no app code, data or dependencies were changed. See the
[verification record](docs/verification/2026-11-30-workflow-adoption.md) for
observed checks and limitations rather than assuming app tests were run.

On resume, inspect actual Git state and this diff before choosing new work.
There were no active OpenSpec changes at adoption. The next action is to review
the workflow changes with Robert; commit/push/deploy still require authorization.
The lead model is app-selected and cannot be verified from repository settings.
Submodule status inspection failed in this sandbox; check it in a working Git
environment before any future equipment update. No tool installation is needed
for this documentation workflow.

- Plan authority: OpenSpec; implementation practices: Superpowers.
- Deferred product ideas remain in [FEATURE-BACKLOG.md](FEATURE-BACKLOG.md).
- No helpers, new vault, product requirements or release were created.

## History: Character Save correction completed

Save now uses the entered name only. New names preserve existing profiles; matching names overwrite after confirmation. Case-insensitive, trimmed matching is retained. Instructions and regression tests updated.
