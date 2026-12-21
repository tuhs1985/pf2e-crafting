# Updating equipment and publishing

You no longer need to download or copy Foundry equipment files yourself.
Run these commands in a terminal opened in this project's folder.

## Quick check

Run `npm run check:pf2e`. It prints our imported version and the newest stable
PF2e version. It does not download equipment, rebuild, change files or publish.
No upstream setup is needed for this check. Internet access is required.

## Normal update: new equipment to published website

1. Run `npm run update:pf2e`.
   This finds the newest stable **PF2e system** release, downloads its equipment
   and material definitions, rebuilds our small database, runs tests, and builds
   the website. It excludes beta releases, Starfinder, and companion modules.
   If already current, it skips the import, tests and build. It preserves unrelated
   edits, but refuses to overwrite edited generated data or a dirty upstream folder.
2. Read the short terminal summary and `.pf2e-update-report.json` in the project
   folder. The report records versions, checks, additions, removals and changed
   values, including quantities, upgrade options and materials. Removals need
   review: they can also represent renamed items. This local report is ignored
   by Git and is not published with the app. Copy useful evidence into the dated
   verification record if it should be retained with the project.
3. Run `npm run dev`, open the local address it prints, and try a few changed items.
4. For a changed database, record the Foundry release and changes under
   [Unreleased](CHANGELOG.md#unreleased). A database-only update is a patch.
   Run `npm version patch --no-git-tag-version` once when preparing the website
   update. If it includes a new feature, use [minor instead](docs/WORKFLOW.md#versioned-releases).
   Skip the bump if the importer found no changes.
5. When ready, commit the changelog, both package files and the changes.
   Push your project as usual. Include the `upstream/pf2e`
   entry: that is just a version pointer, not thousands of equipment files.
   Also include the generated data and `data/pf2e-version.json`.
6. Run `npm run deploy`. Wait for **Published**. GitHub Pages may take a little
   time to show the new build; refresh/reopen the website afterward.

Updating does not commit, push, or publish automatically. Deploy publishes the
website branch; it does not push your source commits on main.

You can ask Codex to **check for equipment updates**, **update equipment**, then
**commit, push, publish** when satisfied. Each request has that scope; updating
alone never authorizes publishing. The same procedure is used each time, without
requiring unrelated edits to be committed first.

## If an update fails

Stop and read the error. The updater attempts to restore every generated source
file and the original upstream revision independently. It reports incomplete
recovery explicitly; do not assume restoration worked if it says otherwise.

`.pf2e-update-state.json` records running, failed or passed status. A failed or
interrupted update blocks `npm run deploy` before its build/publish steps. After
investigating and resolving the cause, run `npm run import:pf2e` to validate the
reviewed current checkout, or retry `npm run update:pf2e` if a newer release is
still needed. A successful run clears the block. Do not delete the state file to
bypass a failed check. An already-current update does not clear a failure.

An interrupted process cannot restore its in-memory backups. Review generated
file edits and the upstream pointer before resuming; preserve any user work.
If local generated edits block another import, review/save them first rather
than forcing an overwrite. The guard covers the documented npm deployment
command; manually running the publishing tool bypasses it. Existing `dist/`
files are left alone, so do not publish that folder after a failed update.

## First time on another computer (or after pulling a changed upstream pointer)

Run `npm install`, then `npm run setup:pf2e`.
Setup retrieves the exact PF2e version recorded by this project, not the newest
release. Run `npm run update:pf2e` when you deliberately want a newer release.
Ordinary website builds use the committed compact data and do not need upstream.

## Other useful commands

- `npm run import:pf2e`: rebuild and validate data from the currently checked-out
  PF2e version, without looking for a newer release.
- `npm test`: run the app's tests.
- `node scripts/pf2e.cjs verify`: check the local update guard without building or publishing.
- `data/pf2e-version.json`: shows the imported release and exact revision.

The upstream repository is https://github.com/foundryvtt/pf2e. It is stored as a
Git submodule in `upstream/pf2e`. Sparse checkout keeps equipment and the material
source directory (plus Git's normal parent/root files) locally. Do not edit that
folder. Your old ignored `src/packs/` folder is left alone but is no longer used.

The generated compact databases and material-table snapshot remain committed.
They are build outputs, not a manually maintained equipment copy. The website
never downloads equipment from GitHub at runtime. Custom magic presets are our
separate reference table and are not rewritten by this updater.

If upstream changes its file format, the importer may need an adjustment. A failed
update should be investigated rather than bypassing the tests.
