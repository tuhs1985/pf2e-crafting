# TUHSRPG app UI guide

Revision 1 · 2026-12-20 · Crafting, Earn Income and Game Summary

Use this guide when building a new TUHSRPG tool or changing an existing interface. Start with the layout, then add the tool’s own fields. Keep each app’s OpenSpec requirements, data model and user workflow intact. This is a visual and interaction reference. It adds no runtime dependency between repositories.

## Page structure

1. Center the app title. Keep the portal control to its left without shifting the title when it expands or disappears.
2. Place **Show Instructions** below the title, closed on first load. Use a real button with `aria-expanded` and `aria-controls`. Change its label to **Hide Instructions** when open. Keep the first steps short. Use expandable topics for longer help or link directly to the user guide on GitHub.
3. Put entry controls first in reading order, followed by results. On wide screens show a short hint in an empty results pane. On phones omit the empty placeholder. Preserve any controls users need before generation.
4. Keep **Generate Summary** prominent and full width. Validate before generating. Show the result and attempt to copy it on that action. Only report a successful copy after it succeeds. Keep selectable output and a way to copy again. Clear or flag stale results after relevant edits.
5. Include **View on GitHub / Report Issues** linking to the app’s repository in a new tab with `rel="noopener noreferrer"`. Use a centered 0.875rem footer, #888 link, underline and #646cff on hover. Preserve app-specific notices.

## Responsive layout

Use CSS viewport width, including on foldables. Keep one mounted set of controls and change their layout with CSS. Preserve input, results, scrollable content, selected tabs and unsaved edits across the breakpoint.

| Behavior | Below 830 CSS px | 830 CSS px and wider |
| --- | --- | --- |
| Width | Centered, up to 500px with 8px outer gutters | Centered, up to 1080px with 8px outer gutters |
| Height | Natural document height | 100vh fallback, then 100dvh |
| Title and instructions | In normal flow, no height cap | Span both columns. Cap the combined header at 45dvh and let it scroll vertically |
| Work area | One column, page scrolls | Split remaining width 53% entry and 47% results after a 12px gap |
| Scroll | One page, no nested workspace scrollbars | Independent header, entry and results scrolling. Keep the page stationary |

### Starting CSS for a new tool

Use a wrapper with three direct children in order, `.workspace-header`, `.entry-pane` and `.results-pane`. Include the title and instructions inside the header. Place extra toolbars or status rows outside the scrollable panes only when their height is accounted for. Use the existing app’s selectors when adapting this example.

```css
body { margin: 0; }
.workspace {
  width: min(calc(100% - 1rem), 500px);
  margin-inline: auto;
  overflow-wrap: anywhere;
}
.workspace > * { min-width: 0; }
.workspace-empty { display: none; }

@media (min-width: 830px) {
  .workspace {
    width: min(calc(100% - 1rem), 1080px);
    height: 100vh;
    height: 100dvh;
    display: grid;
    grid-template: auto minmax(0, 1fr) / minmax(0, 53fr) minmax(0, 47fr);
    gap: 4px 12px;
  }
  .workspace-header {
    grid-column: 1 / -1;
    min-height: 0;
    max-height: 45dvh;
    overflow: auto;
  }
  .entry-pane, .results-pane {
    min-height: 0;
    overflow: auto;
    overscroll-behavior-y: contain;
    scrollbar-gutter: stable;
    padding-bottom: 0.5rem;
  }
  .workspace-empty { display: block; }
}
```

## Visual defaults

Use these values for new components. Match adjacent controls for existing component families. Sizes assume 16px base text. Let controls grow for larger text.

| Element | Default |
| --- | --- |
| Page | #222 background, #eee text, sans-serif, 1rem body and 2rem centered title |
| Card | #262626, 1rem radius, 1.25rem padding, subtle shadow |
| Field group | Fieldset and legend, 1px solid #555, 0.85rem radius, about 0.6rem padding. Legend 0.9rem in #ccc |
| Field row | Labels above inputs, align controls at the bottom, 0.5rem column gap, 4px between dense rows. Allow wrapping and stacking |
| Input or select | Full width, border-box, 38px starting height, 1rem text, #181818 fill, #eee text, 1px solid #444, 0.5rem padding and radius |
| Secondary actions | #333 fill, light text, compact 26–28px desktop minimum, 1px solid #777 for character buttons, 4–6px gaps. Allow larger touch controls |
| Primary action | #111 fill, light text, 1.1rem type, 0.5rem radius, generous vertical padding |
| Instructions toggle | Bold, borderless, 4px radius, 0.5em vertical and 1em horizontal padding |
| Repeated entries | Use a compact add button and group each added item once. Give removals an accessible name identifying the item |

Keep required inputs visible. Put optional detail behind a disclosure when that helps scanning. Avoid layers of empty cards. Use visible focus indicators and associated labels. Allow long names, URLs, errors and generated text to wrap without widening the page.

## Navigation and installation

The browser portal link starts as **⋮** and reveals **← Return** on hover or focus. On touch, the first tap reveals the destination and the second follows [the portal](https://tools.tuhsrpg.com/). Give the link a meaningful accessible name. Hide it for installed standalone, fullscreen display mode and iOS home-screen launches. Keep the GitHub footer available. For new apps, also respond to display changes and browser fullscreen events. Verify offline reopening after the hosted PWA has cached its files.

## Where the apps differ

| App | Preserve this workflow | Local examples |
| --- | --- | --- |
| Crafting | Character and order on the left. Batch orders, generated summary, sheet output and footer on the right. Generate copies one order. Batch and spreadsheet copies are explicit. Keep Edit and Remove on batch rows, and 28px selectors for natural rolls and rune transfers. | `src/components/Workspace.tsx`, `src/components/BatchOrders.tsx`, `src/hooks/useOutput.ts`, `tests/workspace.browser.cjs` |
| Earn Income | Character and downtime on the left. Results & Rolls, Generate, output and footer on the right. Keep separate summary, sheet row and header copy actions. Mode tabs and help icons have their own sizes. | `src/App.tsx`, `src/Instructions.tsx`, `src/SheetOutput.tsx`, `tests/browser/workflow.test.mjs` |
| Game Summary | Keep Session, Designer, template selection and Files above both panes. Generate sits with the form. The right pane shows the recap or Designer preview. The save status and repository link sit below both panes. Designer previews can update live. | `src/App.tsx`, `src/ui/Instructions.tsx`, `src/ui/PortalLink.tsx`, `tests/browser/navigation.test.mjs` |

- **Crafting and Earn Income** put character actions in compact rows with a 26px minimum, 0.8rem text and 4px gaps. Keep the Paizo notice with the footer. Primary button padding is 0.7rem vertically in Crafting and 1rem in Earn Income. For an added row, see Earn Income’s check groups with #202020 fill, 1px solid #444 and 0.65rem radius.
- **Game Summary** uses a flex column around its two-column grid to accommodate the toolbar and footer. It uses 28px minimum buttons on desktop, 34px on narrow screens, and tighter phone card padding. Its short instructions link directly to the full guide. The standalone HTML is specific to this tool.
- **All three** keep layout styles in `src/App.css` with base styles in `src/index.css`. Check the final computed styles because later rules may override earlier defaults. Crafting and Earn Income also specify the breakpoint in `openspec/specs/responsive-workspace/spec.md`.

## Check a new app or layout change

1. Start at 390px with long input and generated output. Expand instructions. Scroll from the title through the result as one page. Check 320px for clipped controls.
2. Without reloading, resize through 829 → 830 → 960 → 1120 → 390px. Confirm the same values, output and selected view survive. Check that the page never scrolls sideways.
3. At 830 × 520, expand enough instructions to overflow. The combined header should be at most 234px tall. Scroll the form, then the results, then the instructions. Only the targeted region should move. Collapse help and check the recovered space.
4. Use Tab and Enter to open help. Test the return link with keyboard and touch, then launch installed and verify it disappears. Check the GitHub destination.
5. Generate with clipboard access allowed and denied. Confirm the result remains usable either way. Edit a field and check stale output. Test offline reload after caching.

## Keeping the guide in sync

Each repository carries a complete copy at `docs/TUHSRPG-UI.md` linked from its root `AGENTS.md`. For a new tool, copy both the guide and the discovery link. When changing a shared rule, compare the three implementations with their maintainers, record exceptions here, advance the revision and update the copies together. Compare the files after normalizing line endings. Keep per-app behavior and test evidence in the app’s own specs and documentation.
