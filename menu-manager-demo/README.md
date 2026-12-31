# Webex Contact Center Menu Manager Demo

A standalone GitHub Pages demo for editing multilingual Webex Contact Center menu prompts and their destinations.

## Files

- `index.html` — page structure
- `styles.css` — styling
- `menu-manager.js` — menu editing, import, validation, overview, and JSON export logic
- `menu-config.json` — repository default/sample configuration
- `menu-lookups.json` — dropdown choices for queues, skills, and menus

## Features

- Loads `menu-config.json` from the repository on startup.
- Automatically renders the **At a Glance** overview as soon as the configuration loads.
- Import a JSON file from your computer or paste JSON directly into the demo.
- Accepts either a full configuration with a `menu_prompts` root or a `menu_prompts` object by itself.
- Validates JSON structure and destination types before replacing the current working configuration.
- Edit Intro, DTMF options, and the special final `optTimeout` option, including multilingual prompts and enabled states.
- Configure Queue/Menu/Prompt/Transfer/Timeout destination types. Queue and menu IDs are selected from friendly-name dropdowns; skill names use a dropdown.
- Lookup values are loaded from `menu-lookups.json`. Values already present in an imported configuration remain selectable even when they are missing from the lookup file.
- Preview and copy the complete JSON configuration.
- Download the edited configuration as `menu-config.json`.

## Publish with GitHub Pages

1. Add the `menu-manager-demo` folder to the root of your `wxcc-widgets` repository.
2. Commit and push the files to the branch/folder configured for GitHub Pages.
3. Open `https://conreskate.github.io/wxcc-widgets/menu-manager-demo/` after the Pages deployment succeeds.

## Important behavior

All edits and imported configurations stay in the browser. The demo does **not** write to GitHub or call Webex APIs. **Load default** discards the current working copy and reloads the repository's `menu-config.json`. Use **Download JSON** to save a modified configuration to your computer.
