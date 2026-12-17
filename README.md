# Ounda

Find what is using your disk, understand it, and choose what to clear. Ounda runs
as a local web app on `127.0.0.1`; scan results stay on your computer and are never uploaded.

## Run it

1. Install Node.js 18.18 or later.
2. In this folder, install the frontend dependencies and build the Next.js static export:
   ```sh
   npm install
   npm run build
   ```
3. Start Ounda:
   ```sh
   npm start
   ```
   Your browser opens at `http://127.0.0.1:4577`.

Options: `node server.js --root <folder>`, `--port 4577`, and `--no-open`.
The existing Node.js server serves the built Next.js frontend and provides the local scan API.
On the scan setup screen, use **Browse folders** to select a specific folder, or enter its path directly.

For a complete picture of the whole disk:
- macOS: give Terminal Full Disk Access (System Settings > Privacy & Security).
- Windows: run the terminal as Administrator.
- Linux: run with sudo, or scan your home folder.

## What you get

- Overview: drive usage, file-type breakdown, and the biggest folders and files.
- Explorer: clickable treemap and table to drill into folders.
- Largest files: filter by type, size, age, or name.
- Space hogs: find caches, `node_modules`, build folders, Trash, Xcode data, and more.
- Duplicates: files verified identical byte-for-byte.

## Deleting safely

- By default, items move to Trash / Recycle Bin. Permanent deletion requires typing `DELETE`.
- Caches and Trash contents are cleared permanently; sending them to Trash would not help.
- Protected locations include your home folder, Documents/Desktop/Pictures themselves,
  system folders, `~/.ssh`, drive roots, and anything outside the scanned folder.
- Docker data, iPhone backups, Downloads, and `.git` are shown with manual-cleanup guidance.
- A random per-run token protects the API; the server only accepts requests from localhost.

## Package for Windows

1. Install Node.js 18.18 or later and run `npm install`.
2. Run `npm run build` to generate the static frontend.
3. Run `npm run electron` to launch the desktop app locally.
4. Run `npm run dist:win` to build the Windows installer. It is written to `release/`.

The desktop app starts its local API server on an available localhost port and closes it
when the app exits. The Windows installer uses `build/icon.ico`.

## Publish a GitHub release

1. Create a GitHub repository for Ounda and replace `YOUR_GITHUB_USERNAME` and
   `YOUR_REPOSITORY_NAME` in the `build.publish` section of `package.json`.
2. Set the `GH_TOKEN` environment variable to a GitHub token that can create releases
   in that repository. Do not commit the token.
3. Update the version in `package.json` for each release, then run `npm run release:win`
   on Windows. Electron Builder creates or publishes a GitHub release with the installer.
4. Verify the release and its installer on GitHub, then share the release page with users.

`release:win` publishes immediately, so use `npm run dist:win` to test the installer
without uploading it. The installer is currently unsigned, so Windows may show a
SmartScreen warning; code signing is recommended for public distribution. GitHub releases
provide downloads, but in-app automatic updates are not wired up yet.
