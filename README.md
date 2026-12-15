# Your Space (MySpace)

**Your phone, finally organized around you.**

Most people carry a powerful pocket computer yet lose their most important things across fragmented apps — scattered notes, AI threads in ChatGPT/Gemini, screenshots in Gallery, voice memos, checklists, and forgotten daily habits.

**Your Space (MySpace)** replaces that friction with one private, customizable **Personal Wall (digital corkboard)** built as a fast, offline-first Progressive Web App (PWA) for mobile Android phones (especially iQOO / OriginOS) and desktop browsers.

---

## Core Idea & Product Vision

- **One Personal Canvas**: Capture notes, AI research snippets, checklists, daily streaks, photos, and voice memos onto a free-form draggable, resizable corkboard.
- **Hardware-Native Capture**: Instant access to your phone's **Camera**, **Microphone**, **Gallery / Device Storage**, **Clipboard**, and **Android Share Target** without switching contexts.
- **Privacy First by Architecture**: Data stays strictly on-device in **IndexedDB (Dexie v2)** by default (`Guest Mode` requires no login). Optional **Supabase** cloud sync pairs with per-user **Row Level Security (RLS)** and an optional client-side **AES-256-GCM Privacy Vault**.
- **Home-Screen First Thinking**: Pin any wall card to a dedicated **Home Widgets Preview** view (`Android / OriginOS Glance Preview`) and install via **Add to Home Screen** (`standalone` PWA mode).

---

## Theme & Visual Design Language

Your Space uses a **refined neo-brutalist** system anchored by high-contrast surfaces paired with **Liquid Glass** interactive pill controls:

### Brand Palette
| Token / Accent | Hex | Role |
| :--- | :--- | :--- |
| **Solar Yellow** | `#FFDD3E` / `#FDD34D` | Brand `UR` icon block, active lenses, primary CTAs, tags |
| **Ink Black** | `#0B0B09` / `#141411` | Hard borders, crisp typography, dark theme wall & cards |
| **Paper White** | `#F7F5EE` / `#FFFFFF` | Light paper corkboard background & crisp white cards |
| **Warm Ember** | `#FF7849` | Missed-habit indicators & destructive confirm actions |

### Three Opaque Corkboard Themes (`src/index.css`)
1. **Dark Ink Corkboard (`.corkboard-dark`)** — Deep `#0B0B09` dotted matrix with warm Solar Yellow dot accents and `#141411` cards.
2. **Paper White (`.corkboard-light`)** — Clean `#F7F5EE` editorial paper board with `#FFFFFF` crisp high-contrast cards.
3. **Solar Poster (`.corkboard-solar`)** — Bold `#FFDD3E` poster background matching the 3D `UR` app icon (`public/brand-icon.png`).

> **Design Rule:** All cards, detail sheets, and Settings/Account modals render on **solid opaque semantic surfaces** (`--ui-card`, `--ui-inset`, `--ui-top`, `--ui-elevated`) for legibility across every theme, while **WebGL2 Liquid Glass** is reserved strictly for pill-shaped (`rounded-full`) navigation, segmented tabs, dock containers, and stateful action controls.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend Framework** | React 19, TypeScript 5.7, Vite 6 (`vite.config.ts`) |
| **Styling & Motion** | Tailwind CSS 3.4 + Framer Motion 12 + Lucide Icons |
| **Interactive Glass** | Zero-dependency WebGL2 components from `bilalgursen/liquid-glass` (`src/components/liquid-glass/`) |
| **Local Storage** | IndexedDB via Dexie v4 (`dexie`, `dexie-react-hooks`, schema v2) |
| **Client Cryptography** | Browser Web Crypto API (`PBKDF2-SHA256` 150k iterations + `AES-256-GCM`) |
| **Cloud Backend (Optional)** | Supabase JS v2 (Auth + Postgres + Storage + RLS) |
| **PWA & Offline** | `vite-plugin-pwa` (Workbox `generateSW`, App Shortcuts, Web Share Target) |

---

## Currently Developed (MVP Status)

### 1. Personal Wall & Adaptive Layout
- **Free-form Canvas (`src/components/WallCanvas.tsx`, `src/components/WallCardFrame.tsx`)**: Drag cards smoothly with optional 16px grid snapping, resize from bottom-right grips, bring active cards to front (`zIndex`), lock positions, pin cards to Widgets, search in real time, zoom (`65%`–`125%`), and run **Tidy Wall** auto-arrangement.
- **First-Run Interest Onboarding (`src/components/common/EmptyWallState.tsx`)**: Pick focus areas (*Study & AI Research*, *Habits & Streaks*, *Daily Checklists*, *Journal & Memories*) to populate a tailored **Starter Wall**, or begin with a blank wall.

### 2. Six Interactive Card Types (`src/components/cards/`)
- **Note / Diary (`NoteCardContent.tsx`)**: Rich personal notes with custom tag pills, character count, and optional attached photo/audio.
- **Checklist (`ChecklistCardContent.tsx`)**: Inline add, toggle, delete, completion counter pill, and smooth progress bar.
- **Streak / Habit (`StreakCardContent.tsx`)**: Daily routine tracker with 7-day interactive done/missed log pills and streak counter.
- **Photo (`PhotoCardContent.tsx`)**: Camera snaps or gallery uploads with **adaptive uncropped aspect sizing** (`computeAdaptiveImageCardHeight` + `object-contain`), client-side compression (`compressImageToBlob`), and preserved PNG/WebP transparency when under `1600px` / `1.5 MB`.
- **Voice Memo (`VoiceCardContent.tsx`)**: Audio playback directly on the card alongside editable transcripts.
- **Research (`ResearchCardContent.tsx`)**: Designed for saving ChatGPT, Gemini, Claude, Perplexity, or Web outputs with source pills, optional reference URLs, one-tap copy, and optional media attachments.

### 3. Hardware Sensors, Storage Attachments & Capture Dock
- **Live Camera (`src/hooks/useCamera.ts`, `CameraCaptureModal.tsx`)**: Real-time `getUserMedia` viewfinder, rear/front lens flip (`environment` / `user`), permission error diagnostics, and canvas photo encoding.
- **Voice Recorder (`src/hooks/useMicrophone.ts`, `VoiceRecorderSheet.tsx`)**: `MediaRecorder` audio capture with pause/resume support and a live 18-bar `AudioContext` + `AnalyserNode` frequency waveform.
- **Device Storage & Drag-and-Drop (`CreateCardSheet.tsx`, `CardDetailModal.tsx`, `WallCanvas.tsx`)**: Attach photos or audio clips from local files directly onto the wall or embedded inside Note/Research cards.
- **Clipboard & PWA Intents (`useClipboardImport.ts`, `PasteImportModal.tsx`, `usePWAInstall.ts`)**: Fast research pasting plus App Shortcut handling (`/?action=camera|voice|paste`) and Android Web Share Target (`/?share=1`).

### 4. Liquid Glass Capsule Controls & Navigation
- **Top Bar (`src/components/TopBar.tsx`)**: Clean 3-part header (`UR` brand mark + centered pill search bar + Liquid Glass **Account** & **Settings** capsules) plus `GlassPillTabs` (`All`, `Research`, `Notes`, `Checklists`, `Streaks`, `Photos`, `Voice`).
- **Bottom Capture Dock (`src/components/BottomCaptureDock.tsx`)**: Floating pill capsule (`GlassLayer`) with `New Card`, `Snap`, `Voice`, `Paste`, and `Attach`.
- **Feedback & Guardrails**: `GlassActionButton` for async states (*Build My Starter Wall*, *Sync Now*) and `GlassSlideToConfirm` to prevent accidental local data wipes in Settings.

### 5. Local-First Sync, Privacy Vault & PWA
- **Dexie v2 (`src/db/myspaceDb.ts`)**: Stores `cards`, `media` blobs, and `settings` offline-first with `syncStatus` flags and soft-delete `deletedAt` tombstones.
- **Privacy Vault (`src/crypto/vaultCrypto.ts`)**: Passphrase-derived key (`PBKDF2-SHA256`, 150,000 iterations, 16-byte salt) kept strictly in memory while unlocked; encrypts card titles, payloads, and local media blobs with `AES-256-GCM`.
- **Supabase Sync (`src/hooks/useAuth.ts`, `src/db/supabaseSync.ts`, `supabase/schema.sql`)**: Google OAuth + Email/Password auth, guest-to-account upload on login, online reconnect sync, Last-Write-Wins (`updatedAt`) reconciliation, JSON backup export, and private `myspace-media` storage protected by Postgres RLS.
- **Home Widgets Preview & PWA (`src/components/HomeWidgetsPreview.tsx`, `vite.config.ts`)**: Dedicated preview showcasing pinned cards as Android/OriginOS widgets, plus installable Workbox Service Worker caching (`dist/sw.js`).

---

## Architecture & Project Structure

```text
├── public/
│   ├── brand-icon.png                # 3D Solar Yellow "UR" brand emblem
│   ├── apple-touch-icon.png
│   └── pwa-{192x192,512x512,maskable-512x512}.png
├── supabase/
│   └── schema.sql                    # Postgres tables, triggers, Storage bucket & RLS
├── src/
│   ├── components/
│   │   ├── cards/                    # 6 card bodies, LockedCardContent & AttachmentPreview
│   │   ├── common/                   # EmptyWallState, GlassPillTabs, ToastStack
│   │   ├── liquid-glass/             # Copied WebGL2 GlassLayer, GlassLens, ActionButton, Slider
│   │   ├── modals/                   # Account, Settings, Camera, Voice, Paste, Create, Detail
│   │   ├── BottomCaptureDock.tsx     # Pill dock for instant capture
│   │   ├── HomeWidgetsPreview.tsx    # Pinned-cards Android widget simulator
│   │   ├── TopBar.tsx                # Header, search pill & category lens filters
│   │   ├── WallCanvas.tsx            # Corkboard viewport, empty/loading states & drop zone
│   │   └── WallCardFrame.tsx         # Draggable / resizable neo-brutalist card shell
│   ├── crypto/vaultCrypto.ts         # PBKDF2-SHA256 + AES-256-GCM client crypto
│   ├── db/
│   │   ├── myspaceDb.ts              # Dexie v2 schema & local card/media serialization
│   │   └── supabaseSync.ts           # Bidirectional LWW push/pull & storage upload
│   ├── hooks/                        # useAuth, useCamera, useMicrophone, useCardsDatabase, etc.
│   ├── lib/supabase.ts               # Optional Supabase client bootstrap
│   ├── types/card.ts                 # TypeScript unions & sync/vault models
│   ├── utils/                        # cardDefaults.ts, dateUtils.ts, mediaUtils.ts
│   ├── App.tsx                       # App state orchestration, intents & modals
│   └── index.css                     # Themes, solid utilities, corkboard patterns & tactile buttons
├── .env.example                      # Optional Supabase credentials template
├── package.json
└── vite.config.ts                    # Vite + Workbox PWA manifest & shortcuts
```

---

## Setup & Installation

### 1. Local Setup (Runs Immediately in Guest Mode)

No backend keys are required to run Your Space offline on your machine or phone:

```powershell
# Install dependencies
npm install

# Start development server (binds --host for LAN & USB testing)
npm run dev
```

Useful scripts from `package.json`:

```powershell
# Static TypeScript validation
npm run typecheck

# Typecheck + production bundle + Workbox PWA service worker build
npm run build

# Serve production build locally to verify PWA manifest & offline SW
npm run preview
```

### 2. Optional Cloud Sync & Auth Setup (Supabase)

To enable **Google OAuth**, **Email/Password login**, and multi-device sync:

1. **Create a Supabase Project** at [supabase.com](https://supabase.com).
2. **Run Database & Storage Migration**:
   - Open the Supabase **SQL Editor** and execute the entire [`supabase/schema.sql`](./supabase/schema.sql) file.
   - This provisions `public.profiles`, `public.cards`, `public.user_preferences`, the `handle_new_user()` auth trigger, the private `myspace-media` Storage bucket, and per-user RLS policies (`auth.uid() = user_id`).
3. **Configure Auth Providers**:
   - Under **Authentication → Providers**, enable **Email** and/or **Google** (supply Google Cloud Client ID & Secret and register the Supabase callback URL).
   - Under **Authentication → URL Configuration**, add `http://localhost:5173` (and your production HTTPS origin) to **Redirect URLs**.
4. **Create `.env`**:
   ```powershell
   Copy-Item .env.example .env
   ```
   Populate `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API** in Supabase.

### 3. Testing on an iQOO / Android Phone

Camera (`getUserMedia`), Microphone (`MediaRecorder`), Web Crypto (`crypto.subtle`), OAuth redirects, and PWA installation require a **secure context (`localhost` or `HTTPS`)**:

- **USB Debugging (Chrome on Android):**
  ```powershell
  adb reverse tcp:5173 tcp:5173
  ```
  Then open `http://localhost:5173` in Chrome on your phone and tap Chrome Menu → **Add to Home screen**.
- **HTTPS Tunnel (Wireless):** Use a temporary HTTPS tunnel (e.g., `cloudflared tunnel --url http://localhost:5173`) to test directly over Wi-Fi.

---

## Things to Develop (Roadmap)

The core PWA wall, hardware capture, themes, and local-first Supabase sync are live. Planned milestones next:

- [ ] **Native Android Home-Screen Widgets (`Jetpack Glance` / Native Wrapper)** — Wrap or pair the PWA via Trusted Web Activity / Capacitor + Kotlin `GlanceAppWidget` so pinned cards from `HomeWidgetsPreview` live directly on the iQOO OriginOS launcher.
- [ ] **Rich Multimedia Web Share Target (`POST` multipart)** — Upgrade `share_target` in `vite.config.ts` and handle `POST` share payloads in a custom Service Worker so images and audio can be shared into Your Space directly from Gallery, ChatGPT, or Voice Recorder.
- [ ] **Cross-Device Privacy Vault Metadata & Media Key Sync** — Replicate vault salt/verifier settings and media `iv`/encryption flags across devices so vault-encrypted photos and voice memos decrypt seamlessly after signing in on a second device.
- [ ] **Daily Focus / Screen-Time Summary Card** — Implement the lightweight Focus & screen-time card type envisioned alongside Streaks and Checklists.
- [ ] **AI Auto-Organization & Semantic Search** — Suggest widget categories, auto-tag pasted research notes, and support semantic/embedding search over saved cards.
- [ ] **Orientation / Ambient Context Adaptation** — Adapt wall column cadence and density dynamically to viewport aspect changes and ambient light preferences.
- [ ] **Automated Unit & E2E Test Suite** — Add Vitest unit tests (`vaultCrypto.ts`, `myspaceDb.ts`, `cardDefaults.ts`, `mediaUtils.ts`) and Playwright mobile E2E flows.
