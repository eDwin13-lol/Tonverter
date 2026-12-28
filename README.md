# Tonverter

High-speed, 100% in-browser video converter with built-in **Google Drive** integration. Pick videos straight from Google Drive, paste public Drive links, or drop local files — convert them directly on your device with zero server uploads.

## Screenshots

### Main Dashboard
![Tonverter main dashboard](docs/screenshots/dashboard.png)

### Advanced Conversion Settings
![Tonverter advanced settings panel](docs/screenshots/advanced-settings.png)

### Built-In Setup & Usage Tutorial
![Tonverter interactive tutorial modal](docs/screenshots/tutorial-modal.png)

## Features

- **100% Client-Side Conversion:** Runs inside a dedicated Web Worker using **Mediabunny** (fast remuxing & hardware-accelerated WebCodecs) with automatic fallback to **FFmpeg.wasm** (`@ffmpeg/ffmpeg`) for broad format/codec compatibility.
- **Google Drive Integration:**
  - Connect your Google account via OAuth 2.0 using the minimal `drive.file` scope.
  - Pick one or more videos directly using the **Google Picker API**.
  - Paste public *"Anyone with the link"* Google Drive URLs (requires only the Google API Key).
  - Optionally auto-upload converted files back to the same Google Drive folder and/or download a local copy.
- **Local File Support:** Drag and drop or browse local videos (`MP4`, `MKV`, `MOV`, `WebM`, `AVI`, `FLV`, `WMV`).
- **Flexible Formats & Presets:**
  - Output formats: **MP4** (`H.264 / AAC`), **MOV** (QuickTime), **MKV** (Matroska), and **MP3** (audio only).
  - Presets: **Auto / Remux**, **High Quality**, **Balanced**, and **Compact 720p**.
  - Expandable **Advanced Settings** for video codec (`Auto`, `H.264 / AVC`, `H.265 / HEVC`, `VP9`, `AV1`), max resolution (`Original`, `4K`, `1080p`, `720p`, `480p`), frame rate (`Original`, `60`, `30`, `24 fps`), and audio bitrate (`Auto`, `320`, `192`, `128`, `96 kbps`).
- **Conversion Queue:** Tracks progress, active engine/mode, retries failed jobs, and lets you remove items or clear completed jobs.
- **Built-In Tutorial Modal:** Click the **TUTORIAL** button in the app header for an interactive walkthrough of Google Drive setup and usage (with copyable snippets, New/Classic Google Cloud UI tabs, and troubleshooting).

## Tech Stack

- **UI & Build:** React 19, TypeScript, Vite 6, Tailwind CSS v4, Lucide Icons
- **Media Engines:** `mediabunny` (WebCodecs / remux), `@ffmpeg/ffmpeg` & `@ffmpeg/util` (WebAssembly fallback)
- **Google APIs:** Google Identity Services (OAuth 2.0), Google Picker API, Google Drive API v3
- **Testing:** Vitest, React Testing Library, jsdom

## Getting Started

### Prerequisites

- **Node.js** 18+ and **npm**
- A modern browser with WebCodecs support recommended (Chrome/Edge/Firefox; Safari supported with fallback)

### Installation & Local Development

```bash
git clone https://github.com/eDwin13-lol/Tonverter.git
cd Tonverter
npm install
npm run dev
```

Open the local URL shown in your terminal (usually `http://localhost:5173`).

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build for production into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run unit tests once with Vitest |
| `npm run test:watch` | Run Vitest in watch mode |

## Google Drive Setup

Local file conversion works immediately with no setup. To enable **Google Picker**, **public Drive links**, and **uploading converted files back to Drive**, you need a free Google Cloud project with:

1. **Google Drive API** and **Google Picker API** enabled
2. An **OAuth 2.0 Client ID** (Web application, Authorized JavaScript origin matching your site URL with no trailing `/`)
3. A **Google Picker API Key**
4. *(Optional)* Your **Google Cloud Project Number (App ID)**

See the complete step-by-step walkthrough in **[GOOGLE_DRIVE_SETUP.md](./GOOGLE_DRIVE_SETUP.md)**, or click the **TUTORIAL** button inside the running app.

### Configuring Credentials

You can provide credentials in either of two ways:

- **In the browser UI:** Click **Configure Drive Keys** (or the **⚙** gear icon in the header). Values are saved in `localStorage`.
- **Via environment variables:** Copy `.env.example` to `.env.local` and fill in your values:

```env
VITE_GOOGLE_CLIENT_ID=1234567890-abc.apps.googleusercontent.com
VITE_GOOGLE_API_KEY=AIzaSy...
VITE_GOOGLE_APP_ID=123456789012
```

Restart the dev server (`npm run dev`) after editing `.env.local`.

## Project Structure

```text
src/
├── components/
│   ├── DriveAuthBar.tsx       # Header bar, Drive auth, credentials modal, TUTORIAL button
│   ├── FormatSelector.tsx     # Output format, presets, upload/download toggles, advanced options
│   ├── JobList.tsx            # Conversion queue UI and job actions
│   ├── SourcePicker.tsx       # Google Picker, public Drive URL input, local drag-and-drop
│   └── TutorialModal.tsx      # Interactive in-app setup & usage tutorial dialog
├── hooks/
│   └── useConversionQueue.ts  # Queue orchestration, worker lifecycle, Drive download/upload
└── services/
    ├── converter/
    │   ├── conversionWorker.ts  # Web Worker choosing Mediabunny vs FFmpeg.wasm
    │   ├── mediabunnyEngine.ts  # Fast remux & WebCodecs transcoding
    │   ├── ffmpegEngine.ts      # FFmpeg.wasm fallback engine
    │   ├── formatSupport.ts     # Engine/format compatibility selection
    │   └── types.ts             # Conversion types and worker messages
    └── drive/
        ├── credentials.ts       # localStorage + .env.local credential resolution
        ├── driveLink.ts         # Public Drive link parsing & metadata fetch
        ├── driveTransfer.ts     # Drive file download & converted upload
        ├── googleAuth.ts        # OAuth 2.0 token request/revocation
        └── googlePicker.ts      # Google Picker popup integration
```

## Privacy & Permissions

- All video processing happens **locally in your browser** — files are never sent to a Tonverter backend server.
- Google Drive authentication requests only the **`https://www.googleapis.com/auth/drive.file`** scope, so Tonverter can only access files you explicitly select with Google Picker and converted files it creates.
- Any credentials entered in the settings modal are stored strictly in your browser's `localStorage`.
