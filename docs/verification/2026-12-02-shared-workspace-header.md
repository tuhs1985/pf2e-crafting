# Shared workspace header - 2026-12-02

## Baseline and scope
Crafting main at 10591e1; tracked files initially clean, existing untracked
attachment folders preserved. Read Earn Income current HEAD ee0727b directly:
App.tsx wrappers, App.css wide rules, responsive-workspace design/spec and
2026-12-02 verification record. No edits to Earn Income, dependencies or data.
Used the existing responsive-workspace capability; new scoped change
shared-workspace-header preserves the earlier archived plan as history.

Source edits are only a shared header wrapper in App.tsx and the App.css grid
rows, header cap and gaps. Form submission, batch controls and footer ownership
are unchanged. One mounted control tree; no width-dependent React branches.
Synced the verified requirement to the existing main responsive-workspace spec.

## Observed checks
- Production/PWA build passed. Existing >500kB bundle warning remains.
- App type check (`npx --no-install tsc -p tsconfig.app.json --noEmit --incremental false`)
  reports three existing TS6133 unused callback parameters (App.tsx current
  lines 956, 1223, 1233). Those callbacks are unchanged from HEAD. No unrelated
  cleanup attempted; do not describe the app type check as passing.
- Headless Edge on local production preview, disposable profile with service
  worker bypass: 360, 410, 829, 830, 860 and 1280 CSS pixels, both collapsed and
  expanded instructions. All geometry assertions passed, no horizontal overflow.
- Wide header spans workspace; panes start aligned 4px below it, at 53/47 widths
  excluding a 12px gap. Workspace measured exactly the viewport height.
- At 850px height, expanded wide header measured 382.5px and panes 463.5px.
  At 860x500, cap was <=225px and panes retained >=250px. Header overflow is
  auto; all instruction details were opened to exercise long content.
- Narrow expanded instructions remain uncapped in normal stacked document flow.
- Independently scrolled each pane with long form/editor content; opposite
  scrollTop and header position remained unchanged.
- Generated a summary, selected Sheet row, opened the column editor and saved a
  disposable character. Repeated 360/860/829/830/1280/410/860 resizing retained
  input/output DOM identity, values, sheet tab/editor and localStorage bytes.
- Added a batch order and repeated 360/830/860/829/1280 transitions; order and
  stored data survived. Screenshot inspected at 860x850.
- Strict OpenSpec validation and diff whitespace checks passed at closure.

## Limits and cleanup
Browser emulation only: no physical foldable, installed PWA or phone keyboard
test. No helper or independent agent review. Calculation/storage unit suites
were not rerun because those implementations did not change; real UI interactions
exercise the affected boundary. Preview/browser were stopped and temporary
profile removed; screenshot retained locally under node_modules/.tmp for review.
No live site, staging, commit, push, deployment or archive action performed.
Next: Robert reviews locally and on his phone if desired; release only on request.

## Release approval
Robert reviewed and requested commit, push and deploy. Archived the completed
change as 2026-12-02-shared-workspace-header; main requirements were already synced.
Deployment performs a fresh production/PWA build. Git/deployment results establish
release status separately from the implementation evidence above.
