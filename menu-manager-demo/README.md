# Menu Manager Demo

A static, browser-only demo for editing Webex Contact Center menu JSON.

## Files
- `index.html` — page structure
- `styles.css` — interface styling
- `menu-manager.js` — editing, preview, and download behavior
- `menu-config.json` — sample repository configuration loaded by the page

## Run locally
Because the page loads `menu-config.json` with `fetch()`, serve this folder over HTTP rather than opening `index.html` directly. For example:

```bash
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Publish with GitHub Pages
Copy this folder into your repository, commit and push it, then enable GitHub Pages for the repository if it is not already enabled. The page will be available at:

`https://conreskate.github.io/wxcc-widgets/menu-manager-demo/`

## Saving changes
The page never writes to GitHub. Edits are held in browser memory. Click **Save changes** to apply edits to the in-browser configuration, then **Download JSON** to download the complete updated configuration as `menu-config.json`. Replace the repository's sample file manually if you want the new configuration to become the next demo's starting point.

The sample IDs and menu content are illustrative.
