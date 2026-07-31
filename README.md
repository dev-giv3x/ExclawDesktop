# Exclaw Desktop

[![Русская версия](https://img.shields.io/badge/README-Русский-6965db?style=for-the-badge)](README_RU.md)

A lightweight native whiteboard and drawing editor for Windows, inspired by the simplicity of Excalidraw and modern Paint-style applications.

Built with **Tauri 2**, **Vue 3**, **TypeScript**, **Pinia**, and **Rough.js**.

> [!NOTE]
> Exclaw Desktop is an independent project and is not affiliated with or endorsed by Excalidraw.

## Features

- Infinite canvas with smooth zooming and panning
- Hand-drawn rendering powered by Rough.js
- Rectangles, diamonds, ellipses, arrows, lines, freehand drawing, text, and images
- Selection, multi-selection, resize, rotation, grouping, locking, and layer ordering
- Stroke, fill, opacity, roughness, corner-radius, and custom color controls
- Undo and redo with bounded history
- Multiple pages stored in one project
- Per-page canvas position, zoom, grid, objects, images, and background color
- Light and dark themes
- English, Russian, and Chinese interface
- Native open, save, Save As, and auto-save
- PNG and JPG/JPEG export
- Recent files
- System tray integration
- Laser pointer
- Sheet lock mode
- Presentation mode with a persistent exit control
- Frameless Windows interface with a custom title bar

## Screenshots

Screenshots are not included yet. Contributions adding current application screenshots are welcome.

## Download

Download Windows and Ubuntu packages from the repository's [Releases](https://github.com/dev-giv3x/ExclawDesktop/releases) page when available.

Supported targets:

- Windows 10
- Windows 11
- Ubuntu 22.04 or newer
- 64-bit systems

Available build formats:

- NSIS setup executable
- MSI installer
- Portable release executable
- Debian package (`.deb`)
- Portable Linux AppImage (`.AppImage`)

### Ubuntu packages

The repository includes a native Ubuntu build workflow. Open **Actions → Build Ubuntu packages → Run workflow**, wait for it to finish, and download the `ExclawDesktop-Ubuntu-x86_64` artifact.

Install the Debian package:

```bash
sudo apt install ./excalidraw-desktop_*.deb
```

Run the AppImage without installation:

```bash
chmod +x Excalidraw_Desktop_*.AppImage
./Excalidraw_Desktop_*.AppImage
```

## Development

### Prerequisites

Install:

- [Node.js](https://nodejs.org/) 20 or newer
- [Rust](https://www.rust-lang.org/tools/install)
- [Microsoft C++ Build Tools](https://visualstudio.microsoft.com/visual-cpp-build-tools/)
- Windows 10/11 SDK

When installing Visual Studio Build Tools, enable **Desktop development with C++**.

### Install dependencies

```bash
npm install
```

### Run in development mode

```bash
npm run tauri dev
```

### Run frontend checks

```bash
npm run test
npm run typecheck
npm run build
```

### Build the desktop application

```bash
npm run tauri build
```

On Windows, the repository also includes a configured build helper:

```powershell
powershell -ExecutionPolicy Bypass -File .\build.ps1
```

Build artifacts are created under:

```text
src-tauri/target/release/
src-tauri/target/release/bundle/msi/
src-tauri/target/release/bundle/nsis/
```

## Project structure

```text
src/
├── canvas/       Canvas interaction and keyboard handling
├── core/         Framework-independent project and history logic
├── elements/     Element types and factories
├── history/      Undo/redo state
├── renderer/     Canvas and Rough.js rendering
├── state/        Pinia application, scene, and page stores
├── storage/      Native project and export operations
├── styles/       Global styling and design tokens
└── ui/           Vue interface components

src-tauri/        Tauri configuration and Rust desktop integration
```

## Project files

Projects are saved as self-contained `.excalidraw` files. A project can contain multiple pages, embedded images, element styles, and per-page canvas state.

Older single-page project data is normalized when opened.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + Z` | Undo |
| `Ctrl + Shift + Z` / `Ctrl + Y` | Redo |
| `Ctrl + C` | Copy |
| `Ctrl + V` | Paste |
| `Ctrl + D` | Duplicate |
| `Ctrl + A` | Select all |
| `Delete` | Delete selected objects |
| `Space + drag` | Pan canvas |
| `Ctrl + mouse wheel` | Zoom |
| `Alt + drag` | Duplicate while moving |
| `Ctrl + G` | Group |
| `Ctrl + Shift + G` | Ungroup |
| `K` | Laser pointer |
| `Esc` | Cancel an interaction or exit presentation mode |

## Performance

Exclaw Desktop is designed to remain lightweight:

- Native Tauri shell instead of Electron
- Request-animation-frame rendering
- Bounded undo history
- Lazy image caching and cleanup
- Guardrails for extremely large image imports
- Optimized release profile with LTO and binary stripping

## Contributing

Issues and pull requests are welcome:

1. Fork the repository.
2. Create a feature branch.
3. Keep changes focused and preserve the lightweight architecture.
4. Run tests, type checking, and the production build.
5. Open a pull request with a clear description and verification steps.

Please avoid expanding the project into a complex Figma-style design tool. Its goal is a focused, fast drawing and whiteboard experience.

## License

A license has not been added yet. Until one is provided, the source code remains under the repository owner's default copyright rights.
