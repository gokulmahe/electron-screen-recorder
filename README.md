# Electron Screen Recorder

A modern, cross-platform screen recording application built with Electron.

## Features

- **Screen & Window Recording**: Select any open window or screen to record.
- **Audio Support**: Record microphone audio. System audio is supported on Windows (and some Mac configurations).
- **Playback Preview**: Preview your selection before recording.
- **Timer**: Real-time recording duration display.
- **Controls**: Start, Stop, Pause, and Resume recording.
- **Save to Disk**: Save recordings as `.webm` files to your preferred location.
- **Cross-Platform**: Builds for macOS (DMG) and Windows (EXE).
- **Dark Mode**: Sleek, modern user interface.

## Setup and Running

### Prerequisites

- Node.js (v14 or higher)
- npm (usually comes with Node.js)

### Installation

1.  Clone the repository or download the source code.
2.  Navigate to the project directory in your terminal.
3.  Install dependencies:

    ```bash
    npm install
    ```

### Running Locally

To start the application in development mode:

```bash
npm start
```

## Building the Application

To create a distributable installer for your operating system:

### macOS

To build a `.dmg` installer:

```bash
npm run build:mac
```

*Note: You may need to code sign the application for it to run on other Macs without warning.*

### Windows

To build an `.exe` installer (NSIS):

```bash
npm run build:win
```

*Note: Building for Windows from a Mac usually requires Wine or running the build on a Windows machine/CI.*

### Linux

To build an `.AppImage` (runs on most Linux distributions):

```bash
npm run build:linux
```

## Troubleshooting

-   **No Audio on Mac**: macOS has strict security permissions. Ensure you grant the app permission to access Screen Recording and Microphone in System Settings -> Privacy & Security. System audio recording on Mac typically requires a virtual audio driver like BlackHole.
-   **Black Screen**: Ensure Screen Recording permission is granted to the terminal or the app itself.
