# Designer Revision 3 verification · December 31, 2026

Local checkout based on 8754812. See the [approved prototype](../previews/designer-v3.html), [shared standard](../TUHSRPG-DESIGNER.md) and [scope](../../openspec/changes/archive/2026-12-31-designer-revision-three/tasks.md).

- Baseline 122 tests passed. The first new mixed text and field case failed on the old Summary reader. After implementation all 124 tests passed, including older character, Summary and Sheet exports, signed columns, hidden values, custom separators, missing clients, zero, literal text and formula protection.
- All 16 Edge workspace tests passed. Both new templates were saved, activated and reloaded. Checked optional client examples and dialog width and action access at 320, 375, 829, 830 and 930 CSS pixels. Also checked drag, arrows, Escape, Undo, guest use, storage failure and batch copies. Inspected screenshots at 375 and 930. Browser emulation only.
- After moving the focus helper into its own hook, source lint, application TypeScript and isolated Vite/PWA build passed. The main bundle still triggers the 500 kB advisory. Outputs under ignored dist-single/verification-designer/revision3.
- Shared guide hashes match for Crafting, Earn Income and Game Summary. Game Summary reports seven compatibility and catalog checks, two phone-sized imports and two render checks passed. GGS and Covalon need no template edits. Other apps have not adopted the new editor code in this task.
- Existing files remain readable. Extended layouts and backups use file version 3. Keep earlier exports when using older offline apps. No live user data, deployment, physical phone or installed PWA test. No separate independent code review.


## 2.5.0 milestone

Following the 2.4.0 website deployment, the same Designer functionality was promoted to 2.5.0. All 124 unit tests passed. Release preparation verified the equipment data and built the standalone HTML and notes. Reviewed the notes and ran all 16 browser checks successfully from the local HTML in offline Edge. No physical device testing.
