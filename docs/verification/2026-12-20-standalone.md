# Standalone release checks, December 20, 2026

Prepared 2.1.0 locally from the existing 2.0.0 baseline. No prior remote
tags or GitHub releases were found. The equipment snapshot is PF2e 8.7.2.

- `npm run release:prepare -- v2.1.0` produced the versioned HTML and notes
  outside the Pages directory. The existing dist/index.html hash stayed unchanged.
- `npm test` passed 110 tests, including milestone and exception selection, patch rejection,
  version mismatch and missing or stale release notes.
- `npm run test:standalone` passed all nine scenarios in headless Edge and
  Chrome from a file URL with networking disabled. No HTTP requests were
  observed. The tests used disposable profiles and a simulated clipboard.
  They covered item lookup, costing, batch reload, character exports and
  imports, sheet templates and responsive controls.
- The regular Vite browser suite passed all nine scenarios in Chrome.
  Workflow YAML parsed and strict OpenSpec validation passed.
- Confirmed checkout and setup-node v6 use Node 24 and the job selects Node 24.
  Verified the three tag patterns and the mandatory HTML attachment. Rebuilding
  v2.1.0 after the milestone change produced the same SHA-256 as the tested file.

These local checks preceded publication. Native clipboard permissions,
physical phones and independent review remain unverified.

## Publication

On December 20, 2026 Eastern time, [run 50708996826](https://github.com/tuhs1985/pf2e-crafting/actions/runs/50708996826)
passed the Node and offline Chrome checks and published [v2.1.0](https://github.com/tuhs1985/pf2e-crafting/releases/tag/v2.1.0)
from `71365ed`. Release notes matched. The 796,358-byte HTML downloaded
from GitHub matched the published SHA-256 digest
`a8a2a9c1a958b9e77c648a78d8865a75123aa5ae2206be12b62ba7889e70cfb8`.
It differed from the Windows preview only in line endings and passed all
nine offline Edge scenarios. Pages remained at `0bb6b80`.

## Archive

Both tasks and all four planning artifacts were complete. The
[release distribution spec](../../openspec/specs/release-distribution/spec.md)
preserves the approved purpose, requirement and three scenarios. Strict
validation passed for all four main specs. No active changes remain.

## Website version policy

Checked the patch and minor examples against the milestone tag filters.
The three release tests and four strict OpenSpec validations passed.
Local documentation links resolved and parsing the updated changelog
reproduced the original 2.1.0 release notes exactly. No version bump was
needed for this documentation change.
