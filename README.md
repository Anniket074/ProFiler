# ProFiler

A Windows file explorer built with Electron, React and TypeScript.

![ProFiler showing a source folder with the preview pane open](screenshots/01_explorer.png)

ProFiler covers the parts of Windows Explorer that get in the way: finding a file by name, seeing what is actually using disk space, and previewing a file without opening an application.

## Features

- List, grid and details views, sortable by name, size, modified date, created date, extension or category
- Automatic category detection: Images, Videos, Audio, Documents, Code, Archives, Executables, Other
- Async recursive search with a configurable result limit
- Streamed folder-size calculation with live progress, so the window never freezes on large folders
- Inline previews: images rendered from disk, text and code read in 256 KB chunks with safe truncation
- Favorites, navigation history, drive picker, custom file categories
- Hidden-file toggle, size filters, multi-select

## Architecture

```
electron/main.ts            main process: filesystem, dialogs, scanning, production static server
electron/preload.ts         typed bridge; only whitelisted operations reach the renderer
src/hooks/useFileExplorer.ts  explorer state: navigation, sorting, selection, search, previews
src/components/views/FileExplorerView.tsx  UI
src/types/workspace.ts      shared types and the window bridge contract
```

Security model: `contextIsolation: true`, `nodeIntegration: false`, and no direct Node access from the renderer. All filesystem work happens in the main process and is exposed through the preload bridge.

## Run

```bash
npm install
npm run dev
```

Package a Windows installer and portable build:

```bash
npm run package:win
```

## Stack

Electron 36, React 19, TypeScript, Vite, Tailwind CSS 4, Radix UI, esbuild, electron-builder.
