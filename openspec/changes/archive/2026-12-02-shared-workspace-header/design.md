# Design

## Context
Existing Crafting responsive-workspace spec and archived foldable plan remain
the baseline. Read Earn Income at ee0727b: App.tsx workspace-header, responsive
App.css, responsive-workspace design/spec and 2026-12-02 verification record.
Its final shared-instructions follow-up had no new browser run, so verify both
expanded and collapsed states here rather than assuming that evidence transfers.

## Decisions
Move the existing title and instructions into a workspace-header sibling before
crafting-entry-pane. Leave form, submit, batch controls and results/footer in
their existing ownership. CSS alone switches layout; no duplicated or conditional
breakpoint trees. At >=830px use existing 53fr/47fr columns, column-gap 12px,
row-gap 4px, grid-template-rows auto minmax(0,1fr), 100vh then 100dvh. Header spans
1/-1, min-height 0, max-height 45dvh and overflow auto. Retain current pane scroll
rules. Narrow header is ordinary uncapped block flow.

## Compatibility and risks
No math, storage, submission or data changes. Test actual body overflow because
global centering and title padding can influence viewport sizing. Avoid changing
unrelated global styling unless measurements show a direct problem. Keep archived
plans as history; this change modifies the same existing capability, not a second
planning system. No helpers or production actions.

## Verification
Local browser emulation at 360, 410, 829, 830, 860 and 1280px, collapsed/expanded
instructions, all details expanded at short height, independent scroll geometry,
DOM identity/state across resizes, generated output tab, batch and saved state.
Build and focused diff/spec validation; distinguish app type-check baseline
issues and physical phone/PWA limitations. No new math tests for wrapper/CSS edits.
