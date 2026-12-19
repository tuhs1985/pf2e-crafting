# Form fixes - 2026-12-19

Routine maintenance on main at ce65318. Preserved existing instruction edits
and attachment folders. No new dependencies or equipment changes.

- Before the fixes, isolated headless Edge showed 4,881 suggestions for “a”,
  retained a weapon transfer after switching through Bastard Sword, and lost
  the unfinished draft after saving another order or reloading during an edit.
- At 390 CSS pixels, “a” returned 50 results. “Striking” ranked the exact name
  first, then prefixes, then other matches. Keyboard selection worked. Typing
  and clicking a different item cleared transfers. Saving Longsword restored
  the unfinished Striking draft with its runestone transfer. At 860 CSS pixels,
  reloading during another edit and canceling restored that draft too.
- The optional pre-edit snapshot is backward compatible. The regression test
  failed before support was added. A malformed optional snapshot is ignored.
  General recovery of invalid primary drafts remains backlog #15.
- Final npm test passed 106/106. The app type check with tsc -p tsconfig.app.json
  --noEmit --incremental false passed. npm run build passed with the existing
  chunk size warning. The browser check preceded the malformed snapshot guard.
- Local Vite browser emulation only. No physical phone, installed PWA,
  independent reviewer or deployment.
