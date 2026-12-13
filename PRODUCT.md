# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js static export served by the existing Node.js server, which continues to own the local scan API. The user approved adding the required frontend dependencies and building the export before launch.

## Users

People who want to understand what is using space on their computer and safely reclaim storage. This audience is inferred from the README.

## Product Purpose

SpaceScope scans a chosen local folder or disk, explains where storage is going, and helps users decide what can be safely removed.

## Positioning

SpaceScope runs as a local web page on the user's computer; scan data is not uploaded.

## Operating Context

The user launches the Node.js server, opens its localhost page, chooses a folder to scan, reviews the results, and may remove selected items.

## Capabilities and Constraints

- The overview shows disk usage, file-type breakdowns, and large folders and files.
- The explorer provides a treemap and drill-down table; additional views cover largest files, detected space hogs, and byte-verified duplicates.
- Deletions default to the recoverable Trash or Recycle Bin; permanent deletion requires typing `DELETE`.
- Protected locations and paths outside the scanned folder cannot be deleted. Caches and Trash contents are permanent cleanups.
- The scan API remains on the existing local Node.js server, bound to `127.0.0.1` and protected by its per-run token.
- The Next.js frontend is a static export served by that same server.

## Brand Commitments

Keep the SpaceScope name and the factual local-only, no-upload promise.

## Evidence on Hand

- `README.md` documents the product, launch workflow, views, and deletion safeguards.
- `server.js` implements local scanning, the localhost API, deletion protections, and the per-run token.
- `public/index.html` contains the current frontend and its existing workflows.

## Product Principles

- Make storage usage understandable before suggesting cleanup.
- Keep scanning on the user's computer.
- Make deletion safeguards and recoverability clear.
- Preserve access to the explorer, largest files, space hogs, and duplicate finder.
