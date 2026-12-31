# global-template-library Specification

## Purpose

Make reusable browser layouts available with and without saved characters.

## Requirements

### Requirement: Global and Character libraries
The Designer SHALL provide separate Summary and Sheet collections for Global and each character, with at most ten templates per collection including a protected Default.

#### Scenario: Existing data
- **WHEN** the app opens or loads an existing profile
- **THEN** existing guest templates are available as Global, loaded characters start in Character, and all layouts, selections and backups remain readable without a rewrite

#### Scenario: New and existing characters
- **WHEN** a character is created or updated
- **THEN** a new character inherits independent global copies and selections, while a matching saved character keeps its own templates even if its name was typed without loading it

#### Scenario: Library switching
- **WHEN** the user switches outputs or libraries
- **THEN** the editor identifies the destination, retains drafts and asks before discarding unsaved work

### Requirement: Independent use and copying
The app SHALL keep applied output separate from the editor destination and avoid live links between libraries.

#### Scenario: Save and apply
- **WHEN** editing Global with a character loaded
- **THEN** Save template keeps the active choice, Save and use remembers the global selection and uses it for that session, and reloading restores the character’s private selection

#### Scenario: Copy to character
- **WHEN** Copy to character is chosen
- **THEN** a uniquely named draft opens in Character and saves independently without replacing a same-named layout

#### Scenario: Temporary use and errors
- **WHEN** either scope is full or persistence fails
- **THEN** keep saved data and drafts intact, explain the problem and allow Use once without writing to storage
