# PhotoVault Deduplicator

> **High‑performance desktop deduplication tool** built with **Electron**, **Vite**, **React** and **SQLite**.  It scans your media libraries, groups duplicate files, and lets you safely delete or restore them.

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Installation & Development](#installation--development)
- [Building for Production (Windows)](#building-for-production-windows)
- [Running the App](#running-the-app)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Key Scripts](#key-scripts)
- [Contributing](#contributing)
- [License](#license)

---

## Features

- **Fast recursive scanning** with progress feedback.
- **Duplicate detection** using basic file‑size/name heuristics and optional cryptographic SHA‑256 hashing.
- **Safe delete workflow** – files are moved to a hidden trash folder before permanent removal, with full undo support.
- **Export reports** in JSON, CSV or XLSX formats.
- **Organize media** into custom folder structures.
- **Cross‑platform UI** built with React + Tailwind (future‑proofed for dark‑mode & glass‑morphism).
- **Automatic Windows installer** via `electron-builder` (NSIS).

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| UI | React 18, Vite, TailwindCSS |
| Desktop shell | Electron 29 |
| Build tooling | electron‑vite, electron‑builder |
| Database | SQLite (via `sqlite` & `sqlite3` npm packages) |
| Language | JavaScript (ESM) |
| Packaging | NSIS (Windows) |

---

## Prerequisites

- **Node.js** ≥ 18 (LTS) – download from <https://nodejs.org/>
- **npm** (comes with Node) – used for dependency management.
- **Git** – for version control.
- **Windows build tools** (only for Windows packaging):
  ```
  npm i -g windows-build-tools   # on an elevated PowerShell
  ```
- **Python 3** (required by `node-gyp` for native modules like `sqlite3`).

---

## Installation & Development

```bash
# Clone the repository (if you haven't already)
git clone https://github.com/yourusername/PhotoVault-Deduplicator.git
cd "g:/Projects/PhotoVault Deduplicator"

# Install dependencies
npm install

# Start the development server (hot‑reload)
npm run dev
```

The app will launch in an Electron window pointing to the Vite dev server.  Changes to source files are reflected instantly.

---

## Building for Production (Windows)

The project ships an `electron-builder.yml` configuration that produces a signed `.exe` installer.

```bash
# Rebuild native modules for the target Electron version
npm run rebuild

# Build the renderer and main bundles
npm run build

# Package the Windows installer
npm run build:win
```

The resulting installer can be found in `release/PhotoVault-Deduplicator-Setup-v1.0.0.exe`.

---

## Running the App

- **Development mode** – `npm run dev` (see above).
- **Production mode** – double‑click the generated `.exe` or run the compiled app from `out/main`.

Typical workflow inside the UI:
1. **Select folders** to scan.
2. Choose **scan modes** (basic, crypto).
3. Watch the live progress bar and activity log.
4. Review duplicate groups, preview files, and decide which to delete.
5. Use the **Trash** view to restore or permanently purge items.

---

## Project Structure

```
PhotoVault Deduplicator/
│
├─ src/                     # Source code
│   ├─ main/                # Electron main‑process code
│   │   ├─ db.js            # SQLite wrapper & schema init
│   │   ├─ ipcHandlers.js   # IPC bridge between renderer & main
│   │   ├─ scanner.js       # Recursive folder scan utilities
│   │   ├─ duplicateEngine.js
│   │   ├─ safeDelete.js    # Trash & undo logic
│   │   └─ organizerEngine.js
│   └─ renderer/            # React UI (Vite entry point)
│       └─ src/            # React components, pages, hooks
│
├─ electron-builder.yml    # Packaging configuration (NSIS)
├─ electron.vite.config.mjs # Vite + Electron integration
├─ tailwind.config.mjs      # Tailwind CSS configuration
├─ package.json            # Scripts, dependencies, metadata
└─ README.md               # ← This file
```

---

## Database Schema

The SQLite database (`photovault.db` in the user‑data folder) contains the following tables (see `src/main/db.js` for the exact `CREATE TABLE` statements):
- `scans` – metadata for each scan run.
- `folders` – unique scanned directories.
- `files` – file records with state (`active`, `marked`, `trashed`).
- `file_index` – quick fingerprint data for fast look‑ups.
- `hashes` – optional SHA‑256 / perceptual hashes.
- `duplicate_groups` – groups of duplicate files.
- `file_groups` – many‑to‑many mapping between files and groups.
- `operations_log` – audit trail for trash/undo actions.

---

## Key Scripts (package.json)

```json
"scripts": {
  "dev": "electron-vite dev",
  "build": "electron-vite build",
  "rebuild": "electron-rebuild -f -w sqlite3",
  "build:win": "npm run rebuild && npm run build && electron-builder --win",
  "preview": "electron-vite preview"
}
```

- **dev** – launches the app in development mode.
- **build** – bundles the renderer and main code for production.
- **rebuild** – recompiles native modules for the bundled Electron version.
- **build:win** – full Windows packaging pipeline.
- **preview** – runs a production‑like preview without creating an installer.

---

## Contributing

1. Fork the repository.
2. Create a feature branch (`git checkout -b feat/awesome-feature`).
3. Follow the existing code style (ESM imports, async/await, lint‑friendly).
4. Run tests (if any) and ensure `npm run lint` passes.
5. Open a Pull Request with a clear description of the change.

---

## License

Distributed under the **MIT License**. See `LICENSE` for full text.

---

*Happy deduping!*
