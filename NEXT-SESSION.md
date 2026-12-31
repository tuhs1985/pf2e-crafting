# Designer and template libraries archived · December 31, 2026

Crafting 2.6.0 shipped through [PR #8](https://github.com/tuhs1985/pf2e-crafting/pull/8) at `8058b5c`. The live site passed the Global copy and reload check. Both completed changes are archived. See [archive verification](docs/verification/2026-12-31-template-archives.md), [Designer requirements](openspec/specs/output-designer/spec.md) and [library requirements](openspec/specs/global-template-library/spec.md). No active OpenSpec changes remain. The [2.5.0 download](https://github.com/tuhs1985/pf2e-crafting/releases/tag/v2.5.0) remains the latest standalone milestone.

# Global template library · December 31, 2026

Robert approved the 2.6.0 website update. [OpenSpec](openspec/changes/archive/2026-12-31-global-template-library/tasks.md) and [verification](docs/verification/2026-12-31-global-template-library.md). Global reuses 2.5.1 guest keys and Character uses existing profiles. No migration required. The 2.5.0 standalone download remains unchanged.

# Guest template save fix · December 31, 2026

Version 2.5.0 was tagged and published from bcb7ef0. The published download passed 16 offline checks. Robert approved the guest persistence fix for website patch 2.5.1. See [verification](docs/verification/2026-12-31-guest-templates.md). Do not replace the published 2.5.0 download.

# Designer Revision 3 promoted to 2.5.0 · December 31, 2026

Robert approved the [prototype](docs/previews/designer-v3.html) including New beside Duplicate. The [guide](docs/TUHSRPG-DESIGNER.md) matches both other apps. Crafting now implements the shared dialogs in both outputs. See [verification](docs/verification/2026-12-31-designer-revision-three.md) and [archived change](openspec/changes/archive/2026-12-31-designer-revision-three/tasks.md). Preserve the [preview notes](docs/verification/2026-12-31-designer-preview.md).

The 2.4.0 website shipped via PR #5. Robert promoted the same functionality to 2.5.0. Standalone HTML and notes prepared locally under dist-single/v2.5.0. Keep older template readers and use version 3 only for extended files.

# Expanded Designer fields shipped and archived - December 30, 2026

Crafting 2.3.0 shipped through [PR #3](https://github.com/tuhs1985/pf2e-crafting/pull/3) at `2fd76de`. All three [tasks](openspec/changes/archive/2026-12-30-expand-designer-fields/tasks.md) are complete. See the [permanent requirements](openspec/specs/output-designer/spec.md) and [verification](docs/verification/2026-12-30-designer-fields.md). No active changes remain. Keep the entry under Unreleased until the next download milestone.

Both Designer dropdowns now group 61 fields by topic. Shared standard revision 2 matches all three repositories.

Includes three separate client fields, clearer fallback help and a sample. See [verification](docs/verification/2026-12-30-client-fields.md).

# Output Designer shipped and archived - December 26, 2026

Crafting 2.2.0 shipped through [PR #1](https://github.com/tuhs1985/pf2e-crafting/pull/1) at `f759ed7`. The [shared standard](docs/TUHSRPG-DESIGNER.md) is in all three repositories. All 19 tasks are complete. See the [permanent requirements](openspec/specs/output-designer/spec.md), [archive](openspec/changes/archive/2026-12-26-add-output-designer/tasks.md) and [verification](docs/verification/2026-12-26-designer-layout.md). No active changes remain. Keep 2.2.0 under Unreleased until the next download milestone.

# Output Designer implemented - 2026-12-25

Local `codex/output-designer` based on `db8d207`. [OpenSpec tasks](openspec/changes/archive/2026-12-26-add-output-designer/tasks.md) complete. See [verification](docs/verification/2026-12-25-output-designer.md). Nothing staged or published. Review locally with `npm run dev` and open Designer next to Show Instructions. Retain Unreleased until website preparation, then use a minor bump. Await authorization for Git, archive and release actions.

# Output Designer proposal - 2026-12-21

Local branch `codex/output-designer` starts at `db8d207`. The [OpenSpec proposal](openspec/changes/archive/2026-12-26-add-output-designer/proposal.md) covers Summary and Sheet. [Planning checks](docs/verification/2026-12-21-output-designer.md) passed. No implementation has started. Resume from the change's tasks after scope review.

# Standalone release - 2026-12-20

For future website updates, follow the [versioning procedure](docs/WORKFLOW.md#versioned-releases).
Record changes under Unreleased as work proceeds. Database updates and bug
fixes are patches. Features are minor updates.

Published [v2.1.0](https://github.com/tuhs1985/pf2e-crafting/releases/tag/v2.1.0)
from `71365ed`. The downloaded HTML passed all nine offline checks in Edge.
See the [publication record](docs/verification/2026-12-20-standalone.md#publication).

The [release requirements](openspec/specs/release-distribution/spec.md)
are synced and the [completed change](openspec/changes/archive/2026-12-20-track-standalone-releases/tasks.md)
is archived. Pages stayed at `0bb6b80`. Collect subsequent changes under
Unreleased for the next milestone, 2.5.0.

# Release preparation - 2026-12-20

The [release workflow](docs/WORKFLOW.md#versioned-releases) and 2.1.0
candidate are ready for review. Subsequent milestones are 2.5.0, 3.0.0 and 3.5.0. The standalone file is
`dist-single/v2.1.0/PF2e-Crafting-v2.1.0.html`. See the
[offline checks](docs/verification/2026-12-20-standalone.md).

No public release, tag or Pages deployment was made. After approval,
confirm the reviewed commit before publishing the v2.1.0 tag. Verify the
GitHub run and downloaded asset. The hosted site remains separate.

# Shared UI guide - 2026-12-20

Crafting's [UI review](docs/verification/2026-12-20-shared-ui.md) checked the
released layout and controls. Generate Summary also copies the single order.
Batch and sheet output have their own copy buttons.

The [shared guide](docs/TUHSRPG-UI.md) is linked from AGENTS.md and
includes the Crafting exceptions.
This documentation pass left the application and deployment unchanged.

# Maintainability release - 2026-12-20

Robert reviewed the eight phases and approved release. Main and origin/main
reached `8a57c85` by fast-forward. GitHub Pages published `0bb6b80` and
the live files matched the production build after propagation.

The [crafting order requirements](openspec/specs/crafting-orders/spec.md)
now cover the released workflow. The completed change is archived and the
merged local branch was removed. Continue from `main`. The earlier review
hold below is historical.

- [Release checks](docs/verification/2026-12-19-maintainability.md#release-verification-2026-12-20)
  include the live site and offline reload in Edge.
- No release steps remain. The archive and notes did not require another deployment.

# Maintainability review - 2026-12-19

The eight [OpenSpec phases](openspec/changes/archive/2026-12-20-refactor-crafting-workspace/tasks.md)
are complete locally on `refactor/maintainability`, based on `e3bbac9`.
The [repository map](docs/REPOSITORY-MAP.md) identifies the new components,
hooks and calculation modules. Existing saves and sheet layouts use their
original formats. Replacing a draft now also dismisses stale suggestions.

Robert will review locally with `npm run dev`. Try a rune upgrade, then start
a batch, edit an earlier order with a partially filled next order, reload and
cancel the edit. Compare Discord and sheet output and try resizing across
830px. Leave the change open and wait for explicit release instructions.

- Git has one local commit per phase. The pre-existing AGENTS.md, workflow
  edits and attachment directories remain outside those commits.
- [Verification](docs/verification/2026-12-19-maintainability.md) covers the
  original release, automated checks, browser comparison and offline preview.
- Independent review and physical phone testing remain open. Repository-wide
  lint still reports eight upstream errors. No push, merge or deployment.

# Form fixes checkpoint - 2026-12-19

Local changes on ce65318 reset transfers on item changes, preserve the unfinished
order across batch edits and limit ranked suggestions to 50. App type checking
is clean. See [verification](docs/verification/2026-12-19-form-fixes.md) and
backlog #15–16. Robert approved commit, push and deployment. Check Git and
the live site for publication status.

# Shared header checkpoint - 2026-12-02

Crafting now has a shared title/instructions header above the wide 53/47 panes,
adapted from Earn Income ee0727b. The 830px breakpoint, 12px column gap and
narrow stacked flow remain; a 4px row gap and capped 45dvh scrolling header keep
both panes usable. Build and browser checks passed at requested widths, including
expanded instructions, independent scrolling, generated output, batches and saved
state through resizes. See [verification](docs/verification/2026-12-02-shared-workspace-header.md).

Robert reviewed the change and authorized commit, push and deployment. The
shared-workspace-header change is archived under
openspec/changes/archive/2026-12-02-shared-workspace-header. Resume by inspecting
actual Git and deployment state on main; existing attachments were preserved.
Main responsive-workspace requirements are synced; archived plans were left
untouched. This checkpoint records release approval, not proof of publication. Three
pre-existing TS6133 unused callbacks still fail the app type check; build passes.
Browser emulation is not physical phone/PWA evidence. No helper, commit, push,
or Earn Income edits occurred during implementation; release is now authorized.

- Source changes: App.tsx header wrapper and App.css responsive grid rules.
- Review screenshot: node_modules/.tmp/shared-header-wide.png (local, ignored).
- User preference: Sol / Medium; request approval before any helper.

## History: Equipment update checkpoint - 2026-11-30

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

Review the [interactive Designer proposal](docs/previews/designer.html) before adopting shared changes. The sample runs offline and resets on reload.

The shared draft and preview include optional drag handles alongside arrows. Refresh the local preview to try them. No app rollout.
