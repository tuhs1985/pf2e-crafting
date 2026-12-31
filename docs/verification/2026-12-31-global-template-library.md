# Global template library · December 31, 2026

Local changes based on 97ae1c2. [OpenSpec requirements](../../openspec/changes/archive/2026-12-31-global-template-library/specs/global-template-library/spec.md).

- The new browser scenario first failed because the library selector was missing. After implementation all 22 Edge checks passed on the development site and again with the standalone HTML offline. All 124 unit tests passed.
- Tested switching with pending edits, saving Global with a loaded character, reloading private choices, copying with duplicate names, deleting the source and temporary use in Summary and Sheet. Verified full and unreadable libraries and a competing write.
- Seeded disposable browser storage using the existing 2.5.1 guest key and a version 1 character with an eleven-column sheet. Opening both and using a layout once preserved the original stored strings. Saving a new character from a renamed form inherited Global.
- Checked 320, 375, 829, 830 and 930 CSS pixels. Inspected 375 and 930 screenshots under ignored `dist-single/verification-designer/global-library/`. No physical phone, installed PWA, real user profile or independent reviewer.
- TypeScript, source ESLint, equipment verification, local web and standalone builds passed. The existing bundle-size advisory remains. No public release, deployment or archive.
