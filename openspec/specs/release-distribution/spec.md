# release-distribution Specification

## Purpose
Track Crafting versions and offer an offline download alongside the hosted calculator.

## Requirements

### Requirement: Versioned release preparation
Preparation SHALL match the package version with release notes and include a standalone HTML file only for 2.1.0 and subsequent X.5.0 or X.0.0 releases without deploying the website.

#### Scenario: Eligible release
- **WHEN** a maintainer prepares 2.1.0, 2.5.0, 3.0.0 or another eligible milestone
- **THEN** the release includes notes and a versioned HTML file that opens from disk without a server and supports item search and calculation offline

#### Scenario: Intermediate version
- **WHEN** a maintainer requests release preparation for an intermediate version or patch
- **THEN** release preparation fails and the version can still be built for local preview

#### Scenario: Missing notes
- **WHEN** the selected version has no matching notes
- **THEN** preparation fails before publication
