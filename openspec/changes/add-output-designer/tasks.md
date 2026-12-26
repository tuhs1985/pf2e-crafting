# Tasks

## 1. Preserve generated orders

- [x] 1.1 Capture compatibility fixtures for default Discord and sheet output across all outcomes, fees, upgrades, materials, ammo, transfers and multiple orders.
- [x] 1.2 Introduce immutable submitted values and resolved fields with stable keys and legacy sheet mappings. Verify draft edits and rejected submissions cannot change results.
- [x] 1.3 Adapt saved batch orders to the same fields without changing batch storage. Test pending edits and order boundaries.

## 2. Layouts and rendering

- [x] 2.1 Define bounded, versioned Summary and Sheet layouts and built-in defaults. Test field references, IDs, duplicate keys, size limits and unsupported versions.
- [x] 2.2 Render summary blocks, inline joins, emphasis, visibility, typed links and mentions. Test empty values, zero, escaping and default fixture parity.
- [x] 2.3 Render joined columns and headers safely. Verify blanks, numeric signs, formula prefixes, delimiters and 11/12/15-column legacy fixtures.

## 3. Profiles and portability

- [x] 3.1 Add independent named collections and selections, protected defaults, session-only use and explicit save actions. Exercise profile switching and failed writes.
- [x] 3.2 Implement standalone layout and character backup round trips. Test legacy files, wrong-kind and oversized imports, collision handling and recovery without silent overwrites.

## 4. Designer experience

- [x] 4.1 Add shared Designer navigation, isolated samples, per-tab undo, reset, dirty-exit handling and save controls. Retain Edit columns as a shortcut.
- [x] 4.2 Build Summary line and field controls with accessible reordering, formatted preview and exact Discord source.
- [x] 4.3 Adapt SheetEditor for joined fields and separators with a labeled table preview and existing column controls.
- [x] 4.4 Connect selected layouts to single and batch output. Check clipboard actions, optional headers, unchanged generation behavior and return to the active order.

## 5. Acceptance and documentation

- [x] 5.1 Exercise keyboard and touch controls, preview navigation, overflow and state retention at 320, 390, 829, 830 and desktop widths. Distinguish emulation from device checks.
- [x] 5.2 Run focused tests, app type checking, lint, production build, standalone offline smoke check and strict OpenSpec validation. Review the integrated diff and record coverage gaps.
- [x] 5.3 Update instructions, README, Unreleased, backlog, verification evidence and handoff for the delivered functionality.

## 6. Approved shared Designer revision 1

- [x] 6.1 Install and verify the common guide and discovery links in all three repositories.
- [x] 6.2 Implement and check template selection, Files, save and session actions, modal editing, help, duplication and previews.
- [x] 6.3 Implement and check grip ordering, keyboard alternatives, focus, cancellation, scrolling and Undo.
- [x] 6.4 Verify compatibility, browser workflows, responsive layout and builds. Update documentation and evidence.
