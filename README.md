# SpaceScope

Find what is using your disk, understand it, and choose what to clear. SpaceScope runs
as a local web app on `127.0.0.1`; scan results stay on your computer and are never uploaded.

## Run it

1. Install Node.js 18.18 or later.
2. In this folder, install the frontend dependencies and build the Next.js static export:
   ```sh
   npm install
   npm run build
   ```
3. Start SpaceScope:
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
