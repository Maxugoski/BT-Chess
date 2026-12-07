# BT-Chess

An offline-first mobile chess application built with **Expo** and **React Native** featuring **Bluetooth Low Energy (BLE)** multiplayer, a built-in **AI bot**, **Pass & Play**, chess clocks, and **PGN export**.

## Features

- **Bluetooth Multiplayer (BLE):**
  - Scan for nearby `BT-Chess` hosts or advertise a match over Bluetooth Low Energy (`react-native-ble-plx`).
  - Newline-framed, chunked JSON-over-Base64 GATT protocol supporting handshake (`hello`), match setup (`start`), moves (`move`), clock sync, resignations, draw offers, and rematch requests.
  - **Simulated Bluetooth Link** mode included so you can test the full Bluetooth match flow on a single device, in Expo Go, or in Web preview.
- **Play vs AI Bot:**
  - Minimax search with alpha-beta pruning, move ordering, and piece-square tables.
  - Three difficulty levels (**Easy**, **Medium**, **Hard**) and selectable color (**White**, **Random**, **Black**).
- **Local Pass & Play:**
  - Two players on the same device with optional board flipping.
- **Full Chess Rules & Controls:**
  - Powered by `chess.js` (castling, en passant, pawn promotion modal, checkmate, stalemate, threefold repetition, insufficient material, and 50-move rule).
  - Time controls: **No Clock**, **Bullet (`1+0`)**, **Blitz (`3+2`, `5+0`)**, **Rapid (`10+0`, `15+10`)**, and **Classical (`30+0`)**.
  - Captured pieces & material advantage display, move history modal, and one-tap **Copy PGN**.
  - Three board themes: **Classic Walnut**, **Midnight Slate**, and **Royal Mahogany**.
  - Tactile haptic feedback on moves, captures, checks, and game end (`expo-haptics`).

## Tech Stack

- **Framework:** Expo (`~58.1.1`) + React Native (`0.88.1`) + TypeScript (`~6.0.3`)
- **Navigation:** Expo Router (`src/app/`)
- **Chess Logic:** `chess.js`
- **Bluetooth LE:** `react-native-ble-plx`
- **UI & Graphics:** `react-native-svg`, `lucide-react-native`, `expo-clipboard`, `expo-haptics`

## Project Structure

```text
BT-Chess/
├── app.json                        # Expo config, router scheme, iOS/Android BLE permissions
├── package.json                    # Dependencies and scripts
└── src/
    ├── app/                        # Expo Router screens
    │   ├── _layout.tsx             # Root Stack navigator & GameProvider
    │   ├── index.tsx               # Match home screen (Bluetooth, Computer, Two Players, Themes)
    │   ├── bluetooth.tsx           # Bluetooth lobby (Host, Scan/Join, Simulated BT)
    │   └── game.tsx                # Active chess board, clocks, actions & game-over modal
    ├── bluetooth/
    │   ├── protocol.ts             # BLE GATT UUIDs, message types, chunking & Base64 helpers
    │   └── bleService.ts           # BLE scanning, connecting, permissions & simulated fallback
    ├── components/
    │   ├── ChessBoard.tsx          # Interactive 8x8 board with legal move & check highlights
    │   ├── ChessPiece.tsx          # Vector SVG chess pieces
    │   ├── MoveHistoryModal.tsx    # Move list & PGN clipboard export
    │   ├── OutlineKingIcon.tsx     # Line-art King icon for match preset cards
    │   ├── PlayerBar.tsx           # Player name, captured pieces, material diff & clock
    │   └── PromotionModal.tsx      # Pawn promotion piece selector
    ├── context/
    │   └── GameContext.tsx         # Centralized game state, clock ticker, AI & BLE sync
    ├── engine/
    │   ├── chessAI.ts              # Minimax + alpha-beta pruning AI
    │   └── chessHelpers.ts         # Captured pieces, game result evaluation & PGN builder
    ├── types/
    │   └── chess.ts                # Shared TypeScript interfaces and types
    └── utils/
        └── timeControl.ts          # Time control presets, board themes & clock formatting
```

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Preview in Expo Go or Web

For UI, AI matches, Pass & Play, and **Simulated Bluetooth** testing:

```bash
npx expo start
```

- Scan the QR code with **Expo Go** on iOS/Android, or press `w` to open in the browser.

### 3. Build for Real Bluetooth LE (Development Build)

`react-native-ble-plx` requires native modules that are not bundled in Expo Go. Use **EAS Build** (no local Android Studio or Xcode required) or local prebuild:

```bash
# Cloud build via EAS
npx eas-cli@latest login
npx eas-cli@latest build:configure
npx eas-cli@latest build -p android --profile development
```

Or locally (requires Android SDK / Xcode):

```bash
npx expo run:android
# or
npx expo run:ios
```

*(Note: `react-native-ble-plx` implements the BLE Central role for scanning and connecting. Two-device BLE hosting requires a native BLE Peripheral GATT server on the host device in a custom development build.)*

## Verification

```bash
npx tsc --noEmit
npx expo lint
```
