# responsive-workspace Specification

## Purpose
Keep crafting inputs and results usable on narrow phones and wide displays, including foldable phones.

## Requirements

### Requirement: Adaptive crafting workspace
The app SHALL stack below 830 CSS pixels and use independently scrolling panes at 830 pixels or wider. Excluding a 12px column gap, form/results SHALL take 53%/47%. A shared title/instructions header SHALL span both columns above panes, with a 4px row gap. Wide height SHALL use 100vh then 100dvh and grid rows auto minmax(0, 1fr); the header SHALL scroll within a maximum 45dvh height.

#### Scenario: Wide viewport
- **WHEN** the viewport is at least 830 CSS pixels wide
- **THEN** the form appears on the left and the batch list, summary, and sheet output appear on the right as applicable
- **AND** scrolling one pane does not scroll the other or the shared header

#### Scenario: Expanded wide instructions
- **WHEN** instructions are expanded on a wide viewport
- **THEN** their header spans both columns and scrolls within 45dvh, leaving usable pane height below

#### Scenario: Narrow viewport
- **WHEN** the viewport is narrower than 830 CSS pixels
- **THEN** header, instructions, form and output stack in document order and scroll together without a header height cap

#### Scenario: Switch layouts during an order
- **WHEN** the viewport crosses the breakpoint with a draft, batch, or output on screen
- **THEN** entered values, saved orders, and the selected output view remain intact with one mounted set of controls
