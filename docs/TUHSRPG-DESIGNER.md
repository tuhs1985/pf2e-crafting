# TUHSRPG Designer conventions

Revision 2 · Approved · December 30, 2026 · Crafting, Earn Income and Game Summary

Game Summary is the starting point. Keep the [shared app guide](TUHSRPG-UI.md) authoritative for the app shell and visual measurements. Each app’s OpenSpec owns its approved behavior.

## Common layout

- Keep the title, help and portal in place when switching modes. Put the app’s working mode first and **Designer** second. Highlight the selected mode.
- Use a compact template chooser, with file actions grouped under **Files**. Show the name of the template in use when editing a different one. In apps with independent output templates the chooser follows the selected output.
- Keep the editor on the left and sample output on the right. At 830 CSS pixels and above use the shared 53/47 grid, 12px gap and independent scrolling. Below 830px use one page with **Preview ↓** and **↑ Editor**. Preserve both drafts and active selections when resizing.
- Use the same dark cards, thin fieldsets and selected button colors. Start with 28px secondary controls on desktop and 34px on phones. Keep labels beside their controls and allow wrapping without horizontal page scrolling.
- Keep samples separate from actual work, clipboard actions and saved layouts. Use **Preview**, **Markdown** and **Plain text** where appropriate. Use labeled cells for spreadsheets.

## Field selection

- Use one native Field dropdown with nonselectable category headings (`optgroup`). Keep the closed control compact and show only the selected field name. Keep Add actions as buttons.
- Choose short categories suited to each app. Use the same category order across that app's editors. Show each applicable field once, omit empty groups and keep existing restrictions on duplicate selections.
- Preserve field identifiers, saved templates, defaults, examples and help. Verify field selection by mouse, keyboard and touch where available.

## Reordering across all three apps

- Give every reorderable section, field, message block and sheet column a six-dot grip at the left, before any visibility checkbox. Keep the labeled up/down buttons on the right for keyboard, touch and single-click use. Disable moves beyond the ends.
- Allow mouse, pen and touch dragging from the grip only. A tap does nothing. Keep scrolling, selection and other controls available everywhere else.
- Highlight the source and draw a blue insertion line between rows. Keep the order unchanged until release. Only accept a drop in the original list.
- Near a scrolling edge, scroll the editor pane on wide screens or the page on narrow screens. Leave the independent preview pane alone.
- A completed move takes one Undo and keeps focus on the moved row. Dropping in place, releasing outside the list, pressing Escape or losing the pointer cancels without changing the draft or Undo history.

Try the reference preview in Crafting at `docs/previews/designer.html` with a mouse and touch. Check both directions, the first and last positions, edge scrolling, cancellation, Undo and the arrow alternative across the 829/830px breakpoint.

## Editor behavior

1. Use compact named rows with type or condition, **Edit**, Duplicate when valid, and accessible up/down arrows. Open a dialog from the name or Edit, following Game Summary and Earn Income. Save the row into the draft or cancel, then restore focus. Keep visibility controls on the row where supported. Escape cancels without saving.
2. Follow Earn Income’s field help. Briefly explain the selected value, show a realistic example and say when it is blank. For example, “Crafting fee · 5 gp · Blank when the fee is off.”
3. Keep the main save pair together and accessible for long layouts. Keep Undo available. Separate resetting a layout from resetting sample values. Warn before losing unsaved edits, including edits in another output tab.

| Action | Effect |
| --- | --- |
| Save template | Save the named layout and stay in Designer. Keep the current selection. |
| Save and use | Save, activate and return to the working mode. Remain in Designer if saving fails. |
| Use once | Apply for this session without overwriting stored data. Offer only where temporary layouts are supported. |
| Duplicate | Start an editable copy with its own name. Preserve the original. |

Never report a temporary layout as saved. Preserve the draft and display a useful error on storage failure.

## Intentional differences

| App | Preserve |
| --- | --- |
| Game Summary | Session, Form and Message layout, Try form, private fields, curated templates and Discord message counts |
| Earn Income | Income calculations, field examples and blank conditions, temporary guest layouts and per-character Summary and Sheet choices |
| Crafting | Order snapshots, batch boundaries, crafting-specific outcomes and charges, per-character Summary and Sheet choices |

Both calculators retain their existing backup compatibility, numeric signs, combined cells, blank columns and spreadsheet safeguards. Shared interactions do not imply interchangeable template files.

## Reference and review

Game Summary at `e4fe543` supplies the reference shell in `src/App.tsx`, row and dialog interactions in `src/ui/Layout.tsx` and `src/ui/Controls.tsx`, and preview behavior in `src/ui/Designer.tsx`. Compare with Earn Income’s `src/Designer.tsx` and `src/BlockEditor.tsx`, and Crafting’s `src/components/Designer.tsx`, `SummaryEditor.tsx` and `SheetEditor.tsx`.

For each revision, compare the same selected row, open editor and save actions at 375px and 930px in all three apps. Check keyboard focus, cancel, storage failure, guest use and resizing across 829/830px. Keep identical copies of this guide in all three repositories, link them from AGENTS.md, and coordinate any shared changes before advancing the revision.
