# Equipment update behavior

## Purpose

Provide a repeatable, reviewable way to bring stable upstream PF2e equipment
into the website without losing local work or publishing failed update output.

## ADDED Requirements

### Requirement: Read-only release check
The updater SHALL report the imported and newest stable PF2e versions without changing the checkout or generated files, excluding drafts, previews and unrelated releases. Update SHALL skip generation when that release and the checked-out revision are already imported.

#### Scenario: Current release
- **WHEN** the recorded release and checkout already match the selected stable release
- **THEN** check reports current and update does not run importers, tests or build

#### Scenario: Release lookup fails
- **WHEN** network access or stable-release selection fails
- **THEN** the command fails clearly without changing equipment or the checkout

### Requirement: Preserve local work
An update or import SHALL refuse locally edited generated data or a dirty upstream checkout before overwriting them, while allowing unrelated working-tree changes. It SHALL neither commit nor publish automatically.

#### Scenario: Generated data has local edits
- **WHEN** update is requested with edited generated equipment data
- **THEN** the updater identifies the protected paths and leaves them intact

### Requirement: Complete semantic report
A successful update SHALL save a report with old/new versions, verification results, added/removed/changed items and material changes. Item comparison SHALL account for prices, quantities, metadata and upgrade choices without treating lookup-index renumbering as a semantic change.

#### Scenario: Upgrade options change
- **WHEN** an item's eligible earlier versions change but its price and other fields do not
- **THEN** that item is reported as changed

### Requirement: Failed updates cannot be published
If generation or validation fails, the updater SHALL attempt original source-file restoration and upstream restoration independently, report recovery failures, and block the deployment command until a successful validated import/update clears the failure state. An interrupted running update SHALL also block deployment.

#### Scenario: Git recovery fails
- **WHEN** an update fails and restoring the upstream revision also fails
- **THEN** source restoration is still attempted and the incomplete recovery is reported

#### Scenario: Failed or interrupted update
- **WHEN** deployment is requested with failed or running update state
- **THEN** deployment stops before building or publishing
