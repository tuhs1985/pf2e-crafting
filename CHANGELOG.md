# Crafting releases

Database updates and bug fixes increment the patch version. New features increment the minor version. Website updates accumulate under Unreleased until the next [download milestone](docs/WORKFLOW.md#versioned-releases). After the initial 2.1.0 exception, downloads follow 2.5.0, 3.0.0, 3.5.0 and so on. GitHub Releases records publication dates.

## Unreleased

- **2.6.0** Switch between Global and Character libraries in Designer. Use a global Summary or Sheet with a loaded character, or copy it into that character’s library. Existing guest templates appear under Global automatically.

- **2.5.1** Guest Sheet and Summary templates now survive a refresh. Use once stays temporary. Updating an existing character keeps their saved Sheet and Summary templates and active selections, even after refreshing the page.

## 2.5.0

- Download `PF2e-Crafting-v2.5.0.html` and open it in a desktop browser to use the full Designer offline. Export your characters from the website and import them into the offline app to bring your templates along.

- **2.4.0** Designer now starts empty templates with New and combines fields and text in Summary lines and Sheet cells. Preview missing client details, customize punctuation per value and apply each edit in one step. Existing layouts and character backups remain readable.

- **2.3.0** Summary and Sheet now group 61 fields by topic. Choose Client name, Client Discord ID and Client Discord mention separately, plus 25 new fields for prices, days spent, materials, rolls, activity, ammunition and formulas. Existing default layouts and client fallback behavior are unchanged.

- **2.2.0** Added Output Designer for custom Discord summaries and spreadsheet rows, including combined cells, sample previews, undo, per-character templates and portable layouts. Works with single orders and batches. Add and edit rows in dialogs, drag the six-dot grips or use arrows to reorder, and try a layout with Use once before saving.

## 2.1.0

- Download `PF2e-Crafting-v2.1.0.html` and open it in a desktop browser to use Crafting offline. No installation or server is needed.
- Includes the equipment catalogue from Foundry PF2e 8.7.2, crafting calculations, batch orders and sheet templates.
- Export characters from the website and import them into the file to bring saved characters and templates along. Browser storage is separate. Copy any unfinished batch details before switching.

## 2.0.0

The existing hosted app already included character saves, item customization, batches, spreadsheet output and the responsive workspace. This baseline predates formal release tracking.
