# Transcript Copier for Microsoft Teams

Chrome extension. It copies or downloads the full transcript of a Teams meeting recording, with speaker names.

## Install in Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click "Load Temporary Add-on…" and select `manifest.json` in this folder.
3. Firefox removes a temporary add-on on restart. Repeat these steps after each restart.

## Install in Chrome

1. Open `chrome://extensions`.
2. Turn on "Developer mode".
3. Click "Load unpacked" and select this folder.

## Use

1. Open the recording page (`https://<tenant>.sharepoint.com/.../_layouts/15/stream.aspx?id=...`).
2. Click "Copy transcript" or "Download transcript" at the bottom right.

## How it works

The extension reads the file path from the `id` URL parameter. The SharePoint shares API resolves the path to a drive item. The `media/transcripts` API returns the transcript as JSON with `speakerDisplayName`. The extension joins consecutive lines from one speaker into one paragraph. It uses your signed-in session. It sends no data anywhere else.

## Build the store package

Run `npx web-ext build -s . -a dist --ignore-files README.md PRIVACY.md icons/icon.svg`. Upload the zip in `dist/` to the Chrome Web Store and to addons.mozilla.org.
