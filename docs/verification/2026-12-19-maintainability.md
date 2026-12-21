# Crafting workspace refactor verification

Branch `refactor/maintainability` from e3bbac9. The existing AGENTS.md and
docs/WORKFLOW.md edits and both attachment directories are outside the change.
Work is inline. No changes to published assets or equipment sources.

## 1. Baseline

- Node 24.17, OpenSpec 1.16.1. All 106 tests passed with `npm test`.
  `npx --no-install tsc -p tsconfig.app.json --noEmit --incremental false` passed.
  Baseline `npm run lint` had nine errors, one existing ts-ignore in App
  and eight under upstream/pf2e. No upstream edits.
- Run `node --test tests/workspace.browser.cjs` with Playwright resolvable via
  Node (on this workstation the bundled runtime node_modules is on NODE_PATH).
  Uses installed Edge by default, or set BROWSER_CHANNEL to an installed
  Chromium channel. No package or browser install is part of the test.
  Vite runs on loopback. Each test uses a fresh browser context with a stub
  clipboard. Native clipboard permissions and phone/PWA behavior are untested.
- Six scenarios passed on the unchanged app. The first run showed autocomplete
  intercepting the upgrade click. The test now dismisses it with Escape.
- Captured comparison hashes in memory at 360, 390, 829, 830, 860 and 1280
  CSS pixels (height 850), with instructions closed and open, and desktop
  batch and editor views. Kept a disposable v1 character and mid-edit batch
  from this build for the final reload check. No real browser data used.

## 2. Item lookup

App type check, focused catalogue ESLint and the two catalogue/item browser
scenarios passed. A separate in-memory comparison matched all 6,010 names,
prices and upgrade lists to the compressed data, and 18 suggestion queries to
a reference sort. Original row order determines upgrade indices and tied results.

## 3. Character

Extracted the fieldset with a single character lock condition. The three
field groups still form the original flat OrderForm on disk. App type check,
focused lint, 20 profile/batch tests and both browser cases for character
and batch state passed. The custom layout was present after reload.

## 4. Item

App type check, focused lint, 19 equipment tests and four browser scenarios
passed after correcting a missing closing tag in the extracted cost label.
The scenarios covered keyboard and pointer selection, customization, formula
setup, packs, edits, and responsive form identity. An extra probe found a
previous autocomplete list can reopen when editing a different order.
Reproduced with the original e3bbac9 App component too. This existing
focus behavior is outside the refactor and was left unchanged.

## 5. Crafting

The three controlled sections now patch a single flat order instead of
copying dozens of fields during restore. Crafting input, roll result, fee
and cost previews use the same resolved item. App type check, focused lint,
35 crafting and sheet tests, and all six Edge scenarios passed. The original
summary, sheet row, modifier warning, Assurance and natural roll checks match.

## 6. Batch

The session hook reads saved state before its first write. Ten Node batch
tests, five selected Edge scenarios, app types and focused lint passed.
The new keyboard-submit check first reproduced stale suggestions after a
draft reset. Binding open lists to their field values closed them on reset
and also resolved the stale edit list noted in phase 4. Additional checks
cover correcting overlaps, removing an edit and declining Clear.

Reloaded the original v1 edit, canceled back to the expected draft, and
matched its sheet preview. The first visual check showed transient list
content and variable editor pixels. After the list correction, comparing
both versions in the same Edge process with software rendering and settled
frames gave 14 identical screenshots and matching editor element bounds.

## 7. Output

App types, focused lint, 25 profile/sheet tests and all eight Edge
scenarios passed. Added an export, reset, import and template deletion
case before extraction. Verified a reordered row and header still describe
the submitted item after editing the form. Copy and preview now share the
same formatted data. The editor state stays mounted across tab changes.

## 8. Integration

The coordinator in App.tsx went from 1,553 lines at `e3bbac9` to 78. Both
output formats share completion dates and charges, and both save controls
share profile storage and notification handling. The header and footer have
their own component file. No CSS, equipment, dependency, storage key or
backup format changes were required.

- All 107 Node tests and nine headless Edge scenarios passed. App TypeScript,
  `eslint src`, strict OpenSpec validation and whitespace checks passed.
  The full `npm run lint` still reports eight errors under `upstream/pf2e`.
  The app's former TypeScript suppression is gone.
- Compared the released code and branch in memory across 7,776 cases covering
  outcomes, prices, modifiers, rune transfers, fees, formulas and quantities.
  Discord summaries, sheet rows, estimates and completion dates matched.
  A 62-order batch matched for Discord and for sheets with headers.
- All 14 settled Edge screenshots matched the release, including expanded
  and collapsed instructions at the six baseline widths, batch and editor.
- `npm run build -- --outDir node_modules/.tmp/crafting-review-e3bbac9`
  passed without replacing the shared dist folder. Vite retained the large
  chunk warning (781.57 kB before gzip, 163.27 kB after).
- In a local production preview, Edge's service worker controlled an offline
  reload with a disposable character and mid-edit batch from the release.
  Cancel restored the unfinished order, including the client, date and rune.
  Sheet preview and captured copy text matched. After resizing from 390 to
  860 CSS pixels, both panes scrolled independently under the shared header.

The browser checks used emulation, a simulated standalone flag and an isolated
clipboard. No physical phone, installed PWA or native clipboard test was run.
No independent reviewer participated. The branch awaits Robert's review.
No push, merge, deployment or OpenSpec archive was performed.

## Release verification 2026-12-20

After Robert's approval, main advanced from `e3bbac9` to `8a57c85` by
fast-forward. All 107 Node tests passed before and after the merge. App
TypeScript, source lint, the equipment guard and strict OpenSpec validation
passed. GitHub confirmed main at the reviewed commit. The guarded deployment
built successfully with the existing large chunk warning. [Pages run
50700788209](https://github.com/tuhs1985/pf2e-crafting/actions/runs/50700788209)
succeeded for `0bb6b80`.

The first live request returned the prior bundle. After propagation, the
HTML, JavaScript, CSS, service worker and web manifest matched the local
build after normalizing line endings. A disposable Edge session generated
20 arrows from two packs at 390px, opened the sheet preview at 860px and
reloaded offline through the service worker. Striking (Major) showed the
expected 30,000 gp upgrade. No page errors occurred. This check used an
emulated viewport. Physical phone and installed PWA testing remain unverified.

## Archive verification 2026-12-20

All four planning artifacts and eight tasks were complete. The new
[crafting orders spec](../../openspec/specs/crafting-orders/spec.md) preserves
the approved purpose, two requirements and six scenarios. Its contents matched
the [archived change](../../openspec/changes/archive/2026-12-20-refactor-crafting-workspace/specs/crafting-orders/spec.md)
before and after the move. Strict validation passed for all three main specs.
OpenSpec listed no active changes.

The local `refactor/maintainability` branch matched `main` at `8a57c85`.
Git confirmed the merge and removed the local branch. There was no matching
remote branch. This housekeeping changed only documentation and OpenSpec files.
