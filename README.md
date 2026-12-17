<div align="center">

<img src="public/favicon.svg" alt="Pinchcraft logo" width="88" />

# Pinchcraft

**Build in 3D with your bare hands.**

Pinch the air to place blocks, close your fist to carry them, and open your hand to drop them back on the grid.<br />
Your webcam is the only controller, and nothing leaves your computer. The interface is in Vietnamese.

[**Live app**](https://pinchcraft.vercel.app) · [How it works](#how-it-works) · [Report an issue](https://github.com/Hank62-dev/pinchcraft/issues)

[![License: MIT](https://img.shields.io/badge/license-MIT-059669.svg)](LICENSE)
![React 19](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=white)
![Vite 8](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-WebGL-000000?logo=threedotjs&logoColor=white)
![MediaPipe](https://img.shields.io/badge/MediaPipe-Hands-0097a7?logo=google&logoColor=white)

<br />

<img src="docs/images/home.webp" alt="Pinchcraft start screen with a voxel arc reactor on a holographic plate" width="860" />

</div>

---

## Table of contents

- [Features](#features)
- [Gestures](#gestures)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Scripts](#scripts)
- [Deployment](#deployment)
- [Project structure](#project-structure)
- [Credits](#credits)
- [License](#license)

## Features

| | |
|---|---|
| ✋ **Hands as the controller** | Two hands are tracked at once. Each gesture does one job, so building, carrying and turning the view never get mixed up. |
| 🎯 **A HUD that follows your hand** | A ring around your palm shows how close your fingers are to touching, how far you are reaching, and what you are doing. |
| 🧱 **Build in strokes** | Pinch and drag to lay a line of blocks. The stroke stays on one layer, so walls and floors come out straight. |
| 🎨 **Paint and erase** | Switch tools to recolor or remove blocks, with six colors to choose from. |
| ☝️ **Press buttons from the air** | Point at a button and hold still to press it, without reaching for the mouse. |
| ↩️ **Undo everything** | A whole stroke, a move or clearing the plate is one step to undo or redo. |
| 💾 **Save and export** | Your build is saved in the browser. Save it as a file, or export GLB for Blender and STL for 3D printing. |
| 🖱️ **No webcam? No problem** | Mouse and touch work too. |
| ♿ **Accessible** | Works with a keyboard and respects the reduced motion setting. |

<p align="center">
  <img src="docs/images/grab.webp" alt="A closed fist carrying the whole structure, which glows gold while held" width="420" />
  &nbsp;
  <img src="docs/images/air-press.webp" alt="A pointing finger holding still over the red color to press it" width="420" />
</p>

## Gestures

| Gesture | Action |
|---|---|
| 🤏 **Pinch** | Place, paint or erase the block you are aiming at. Keep pinching and move to draw a stroke. |
| ✊ **Fist** | Pick up the group of blocks near your palm. Move your hand, or push it toward the screen, to carry it. |
| 🖐️ **Open hand** | Drop the group. It snaps to the grid, or goes back if the spot is taken. |
| ☝️ **Point** | Move to turn the view. Hold still over a button to press it. |
| 🤏🤏 **Pinch with both hands** | Pull apart or together to zoom. |

Turn on **Đặt tự do** (free placement) to place blocks in mid-air at the depth of your hand instead of on the surface you aim at.

### Mouse and keyboard

| Input | Action |
|---|---|
| Click | Use the selected tool |
| Drag | Turn the view |
| Wheel | Zoom |
| <kbd>Shift</kbd> + drag | Draw a stroke |
| <kbd>Alt</kbd> + drag | Move a group of blocks |
| <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> | Place, paint, erase |
| <kbd>Ctrl</kbd> + <kbd>Z</kbd> | Undo |
| <kbd>Ctrl</kbd> + <kbd>Y</kbd> or <kbd>Ctrl</kbd> + <kbd>Shift</kbd> + <kbd>Z</kbd> | Redo |

## How it works

1. **See**: MediaPipe Hand Landmarker finds 21 points on each hand in every webcam frame, both on the image and in real 3D.
2. **Read the gesture**: how straight each finger is, and the gap between thumb and index, are measured from the 3D points. Turning your hand or moving it away from the camera does not change them. A new gesture must last a few frames before it counts, so one blurry frame never drops what you are holding.
3. **Steady the hand**: a One Euro filter removes the shake when your hand is still and keeps up when it moves fast.
4. **Find the depth**: the size of your hand on screen compared with its real size tells how far it is from the camera, so pushing your hand forward reaches deeper into the scene.
5. **Aim**: a ray from the camera through your fingertips walks the grid cell by cell until it meets a block or the plate.

Video from the webcam is processed on your computer and never uploaded. The model and its runtime are served with the app, so no CDN is involved.

## Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, CSS Modules, Zustand |
| **3D** | Three.js, React Three Fiber, GLSL shaders, instanced rendering |
| **Hand tracking** | MediaPipe Tasks Vision (Hand Landmarker), WebAssembly, WebGL |
| **Export** | GLTFExporter, STLExporter |
| **Tooling** | pnpm, Vitest, Vercel |

## Architecture

```mermaid
flowchart LR
    Cam["Webcam"]
    Mouse["Mouse and touch"]

    subgraph Browser["Pinchcraft (browser)"]
        Model["track-hands<br/>MediaPipe model"]
        Hand["entities/hand<br/>gestures, filters, depth"]
        Bench["workbench<br/>gestures to actions"]
        Sculpt["sculpt<br/>place, paint, erase, carry"]
        View["orbit-view<br/>camera"]
        Air["air-press<br/>buttons"]
        Voxel["entities/voxel<br/>grid, history"]
        Scene["3D scene<br/>(GLSL)"]
        Saved[("localStorage")]
    end

    Cam --> Model --> Hand --> Bench
    Mouse --> Bench
    Bench --> Sculpt --> Voxel --> Scene
    Bench --> View --> Scene
    Bench --> Air
    Voxel --> Saved
```

The code follows Feature-Sliced Design: `app → pages → widgets → features → entities → shared`. A test fails when an import goes the wrong way between layers, crosses between slices, or reaches inside a slice instead of using its `index.ts`.

## Getting started

### Prerequisites

- [Node.js 22+](https://nodejs.org)
- [pnpm](https://pnpm.io/installation)
- A webcam, for hand tracking

### Install and run

```bash
git clone https://github.com/Hank62-dev/pinchcraft.git
cd pinchcraft
pnpm install
pnpm dev
```

Open **http://localhost:5173** and press **Bật camera** (turn on camera). Browsers only allow the webcam on `localhost` or `https`.

For the best tracking, keep your hand 40 to 80 cm from the camera in good light.

## Scripts

| Command | Description |
|---|---|
| `pnpm dev` | Start the app |
| `pnpm build` | Type-check and build |
| `pnpm preview` | Serve the build locally |
| `pnpm test` | Run the tests |
| `pnpm typecheck` | Check types |
| `pnpm assets` | Copy the MediaPipe runtime into `public/`. Runs on its own before `dev` and `build`. |

## Deployment

The app is a static site. On **Vercel**, import the repository and deploy: [`vercel.json`](vercel.json) builds it with Vite into `dist`.

## Project structure

```text
pinchcraft/
├── public/
│   └── models/       # Hand Landmarker model
├── scripts/          # Copies the MediaPipe runtime
├── src/
│   ├── app/          # Entry, global styles, layer rules test
│   ├── pages/        # Workshop
│   ├── widgets/      # Workbench and hand HUD, tool dial, command bar, guide, start screen
│   ├── features/     # Track hands, sculpt, orbit view, air press, save and export
│   ├── entities/     # Hand, voxel
│   └── shared/       # Filters, geometry, notices
├── docs/images/      # README screenshots
└── vercel.json
```

## Credits

- Hand tracking: [MediaPipe Hand Landmarker](https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker) by Google, under the Apache License 2.0.
- Typeface: [Saira](https://fonts.google.com/specimen/Saira) by Omnibus-Type, under the SIL Open Font License.
- Icons: [Lucide](https://lucide.dev), under the ISC License.

## License

Released under the [MIT License](LICENSE). © 2026 Võ Gia Huy.
