# Proposal

## Why
The title and instructions currently scroll with Crafting's form while results
start above them. A shared header makes both panes begin together and matches
Earn Income's verified structure at reference commit ee0727b.

## What Changes
- Move existing title/instructions wrappers into one shared header.
- Keep a viewport-height wide grid with auto header and bounded scrolling panes;
  cap expanded header content at 45dvh and retain 53/47 columns with 12px/4px gaps.
- Preserve narrow document flow, mounted state, form submission and footer.

Non-goals: calculations, saved formats, batch behavior, device detection or release.

## Capabilities
### New Capabilities
None.
### Modified Capabilities
- `responsive-workspace`: shared header above independently scrolling panes.

## Impact
Crafting App.tsx wrappers and App.css, responsive specification, and verification
documentation. Read Earn Income directly; no edits to its repository or new dependencies.
