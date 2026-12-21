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

The hosted GitHub Actions run, native clipboard permissions, physical phones
and independent review remain unverified. No release or deployment was made.
