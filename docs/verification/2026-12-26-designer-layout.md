# Designer cosmetic pass, December 26, 2026

Compared the local Game Summary standalone and Crafting preview side by side at 375 and 930 CSS pixels. Inspected Game Summary at e4fe543 read-only. Crafting now retains its header and workspace navigation, with compact editable rows and labeled template and preview areas. The active OpenSpec change remains add-output-designer.

- Inspected the revised summary and sheet views in headless Edge, including a 320px expanded row. No horizontal document overflow at 320, 375 or 930 pixels.
- All 14 workspace tests passed on the offline preview and Vite. Coverage includes keyboard and touch emulation, draft retention, collapsed controls, templates, batches, copy interception and resize through 829/830.
- The catalogue test intermittently refocused before pending 100 ms blur callbacks finished. Offline passed on rerun. The final Vite test waits for all pending closes before refocus. Production autocomplete behavior is unchanged. Extremely rapid refocusing may still close suggestions.
- App TypeScript, src ESLint, strict OpenSpec validation, Git whitespace checks and the isolated standalone build passed. Local captures and the preview are under ignored dist-single/verification-designer.

No physical device, live Discord or spreadsheet paste testing. Reviewed inline without an independent reviewer.

## Cross-app coordination

Both maintainers responded. Compared the Game Summary and Earn Income Designer source with Crafting and checked the [draft conventions](../TUHSRPG-DESIGNER.md) against the shared UI guide. Sent both sessions the recommendation for context. Documentation only in this follow-up. No runtime checks repeated or changes made to the sibling apps.

## Interactive proposal

[Standalone design preview](../previews/designer.html) uses isolated in-memory samples. Headless Edge offline checked all three app variants at 320, 375, 830 and 1120px without horizontal overflow. Checked edit, undo, duplicate, save and use, use once, cancel and switching tabs. Inspected the desktop and phone dialog captures. File round trips, physical devices and real app integrations were outside this prototype check.

## Optional drag reordering

Checked the six-dot grip in the offline preview with headless Edge. All three samples and both tabs passed first/last moves, insertion markers, Escape and single-step Undo. Checked keyboard arrow controls, taps, unchanged drops, drops outside the list, and horizontal row fit at 320, 375, 829, 830 and 1120 CSS pixels. Emulated touch passed drag, cancellation, normal swiping outside the grip and edge scrolling. At 830px the editor scrolled independently of the preview. Physical phone and pen untested. Scope limited to the draft and prototype.

## Approved revision 1 in Crafting

- Coordinated with Earn Income and Game Summary. Verified identical guide hashes and AGENTS.md links in all three. Implementation checks below cover Crafting only.
- 119 unit checks passed, including extra sheet columns and import validation. App TypeScript and source lint passed. Isolated website/PWA and standalone builds succeeded under dist-single/verification-designer/revision1. Vite warned about the 806.57 kB JS bundle.
- All 15 browser tests passed on each of the local Vite server and offline standalone in Edge. A concurrent build caused a file watcher lock in the initial server run. Reran after building. Includes dialog focus, keyboard, drag and cancellation, nested fields, Undo, temporary layouts, persistence failures, batch output and backups.
- Reviewed narrow and wide layouts at 320, 375 and 930 CSS pixels. Additional 375px touch emulation verified drag, Undo, edge scrolling and pointer cancellation. At 930px the editor scrolled 192px while preview scroll stayed at zero. Save controls release their sticky position during drag.
- Inline review only. No physical phone, installed PWA, pen or external spreadsheet/Discord paste verification. No publication.

## Add field follow-up

Compared the main add actions against the preview. A new regression check failed on the missing Summary button before the fix. Summary now opens a dialog directly and offers Line type inside. Both editors use a + Field button to append and focus a selector inside a combined value. Sheet retains the separate blank-column shortcut.

All 15 local browser checks, app TypeScript and source lint passed. Rebuilt isolated standalone and checked both tabs offline at 320, 375, 829, 830 and 930 CSS pixels in Edge. Confirmed no top-level add dropdown, dialog opening, added field focus, cancel, save, Undo and horizontal fit. No physical device check.

## Website shipment and archive

[PR #1](https://github.com/tuhs1985/pf2e-crafting/pull/1) merged 7b428e9 into main at f759ed7. All 119 unit tests and equipment verification passed. The 2.2.0 production build published to gh-pages at 148c9c8. Live JavaScript, CSS and service worker hashes matched the local build. The existing bundle size warning remains.

Confirmed the merged branch tip and all 19 completed tasks. Synced the purpose and seven requirements to the [permanent spec](../../openspec/specs/output-designer/spec.md) before archiving the [change](../../openspec/changes/archive/2026-12-26-add-output-designer/proposal.md). This documentation follow-up requires no deployment.
