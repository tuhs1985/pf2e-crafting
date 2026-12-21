## Context
Crafting imports its equipment and rules locally. Its existing distribution expects a web origin.

## Goals / Non-Goals
Reuse the app and support offline file launches without changing the hosted build. No automatic publication, remote sync or migration of browser data.

## Decisions
Use the package version and changelog for release identity. Allow v2.1.0 once, then only vX.5.0 and vX.0.0. Filter tags and reject ineligible versions during preparation. Each release includes notes and one self-contained HTML. Use Node 24 for Actions and the build. Run Vite in memory without the PWA plugin and reject unexpected assets. Keep output outside dist. Use GitHub Releases after explicit approval.

## Risks / Trade-offs
Local storage and clipboard access depend on browser policy and file location. Document backup and manual copy. Rebuild from the target revision after a failure. Never upload a previous build in its place.
