# Your Space (MySpace)

**Your phone, finally organized around you.**

Most people carry a powerful pocket computer yet lose their most important things across fragmented apps — scattered notes, AI threads in ChatGPT/Gemini, screenshots in Gallery, voice memos, checklists, and forgotten daily habits.

**Your Space (MySpace)** replaces that friction with one private, customizable **Personal Wall (digital corkboard)** built from the ground up as a **mobile-first, Android-compatible Progressive Web App (PWA)** (tested for iQOO / OriginOS & Android Chrome) that installs onto your home screen and feels like a native app while also scaling cleanly to desktop browsers.

---

## Use It as an Android Mobile App

Your Space is built as an installable **`standalone` Android PWA** (`display: standalone`, `orientation: portrait-primary`, maskable launcher icons, offline Workbox caching):

1. Open your deployed HTTPS URL (e.g., on Vercel) or local tunnel in **Chrome on Android**.
2. Tap the Chrome menu (`⋮`) → **Install app** / **Add to Home screen** (or use the install prompt inside **Account Hub → Settings**).
3. Launch **MySpace** directly from your home screen with its 3D **UR** app icon — no browser address bar, full safe-area framing, and offline-first storage even with zero signal.

### Native-Style Android Capabilities Built In
- **App Icon Shortcuts (`vite.config.ts`)**: Long-press the installed Android launcher icon to jump straight into **Snap Photo** (`/?action=camera`), **Record Voice Memo** (`/?action=voice`), or **Paste Research** (`/?action=paste`).
- **Android Web Share Target (`/?share=1`)**: Use Android's **Share** menu inside **ChatGPT**, **Gemini**, or **Chrome** to send text and links straight onto your Personal Wall.
- **Offline Reliability**: Service Worker precaching (`dist/sw.js`) + **IndexedDB (Dexie v2)** keep every note, photo, checklist, habit streak, and voice recording usable offline.

---

## Built for Mobile & Android Ergonomics

Every layer of the UI is intentionally engineered for one-handed mobile usability **separately from desktop**, rather than squeezing a desktop canvas onto a phone screen:

- **Separate Mobile vs. Desktop Card Sizing (`getResponsiveCardDimensions`, `WallCanvas.tsx`)**: Cards created on mobile (`< 640px`) automatically use balanced mobile widths (`256px–324px`) and compact heights (`176px–244px`), while desktop (`>= 640px`) keeps spacious `312px–328px` layouts. Pre-existing desktop-wide cards automatically reflow inside narrow phone screens with zero horizontal clipping.
- **Zoom Out & Fit-All Overview (`30%–125%`)**: Tap the floating **`Fit All`** / zoom pill on the canvas to shrink the entire board into one overview glance on mobile, then tap any card to open its full detail sheet or tap **`100%`** to zoom back in.
- **Swipeable, Customizable Pill Navbar (`TopBar.tsx`, `GlassPillTabs.tsx`, `CustomizeNavModal.tsx`)**: Category filters slide horizontally via touch (`touch-action: pan-x`) across every tab (`All`, `Research`, `Notes`, `Checklists`, `Streaks`, `Photos`, `Voice`), auto-center on selection, and let users rename, reorder, show, or hide tabs.
- **Mobile Header Simplicity & Unified Account Hub (`AccountModal.tsx`)**: On mobile, redundant settings buttons are hidden from the top bar so only your **Account** menu pill sits top-right (opening Profile, Google/Email Sign-In, Appearance Themes, **Settings & Privacy Vault**, **Home Widgets Preview**, **Customize Navbar**, and **Tidy Wall**). On desktop, a sleek **Gear icon** sits alongside Account.
- **Clickable UR Logo Home Navigation**: Tapping the **UR / Your Space** logo on mobile or desktop immediately exits overlays/widgets, resets filters and search, restores `100%` zoom, and returns to the top of your Personal Wall.
- **Thumb-Zone Capture Dock & Notch Safety (`BottomCaptureDock.tsx`, `index.css`)**: Single-line floating capture dock (`New Card`, `Snap`, `Voice`, `Paste`, `Attach`) positioned comfortably for thumb reach with `viewport-fit=cover` + `.pt-safe` / `.pb-safe` safe-area padding for Android status and gesture bars.

---

## Theme & Visual Design Language

Your Space uses a **refined neo-brutalist** system anchored by solid opaque surfaces paired with **Liquid Glass** interactive pill controls:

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

> **Design Rule:** All cards, detail sheets, and Settings/Account modals render on **solid opaque semantic surfaces** (`--ui-card`, `--ui-inset`, `--ui-top`, `--ui-elevated`) for outdoor & mobile legibility across every theme, while **WebGL2 Liquid Glass** is reserved strictly for pill-shaped (`rounded-full`) navigation, segmented tabs, dock containers, and stateful action controls.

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
| **PWA & Android Targets** | `vite-plugin-pwa` (Workbox `generateSW`, App Shortcuts, Web Share Target) |

---

## Currently Developed (MVP Status)

### 1. Personal Wall & Adaptive Mobile/Desktop Layout
- **Responsive Canvas (`src/components/WallCanvas.tsx`, `src/components/WallCardFrame.tsx`)**: Drag cards with optional 16px grid snapping, resize from bottom-right grips, z-index focus stacking, position locking, Home Widget pinning, real-time search, `30%–125%` zoom with **`Fit All`** overview mode, mobile-aware single-column reflow, and **Tidy Wall** auto-arrangement.
- **First-Run Interest Onboarding (`src/components/common/EmptyWallState.tsx`)**: Pick focus areas (*Study & AI Research*, *Habits & Streaks*, *Daily Checklists*, *Journal & Memories*) to populate a tailored **Starter Wall**, or begin with a blank wall.

### 2. Six Interactive Card Types (`src/components/cards/`)
- **Note / Diary (`NoteCardContent.tsx`)**: Personal notes with custom tag pills, character count, and optional attached photo/audio.
- **Checklist (`ChecklistCardContent.tsx`)**: Inline add, toggle, delete, completion counter pill, and progress bar.
- **Streak / Habit (`StreakCardContent.tsx`)**: Daily routine tracker with compact 7-day done/missed matrix pills and streak counter.
- **Photo (`PhotoCardContent.tsx`)**: Camera snaps or gallery uploads with **adaptive uncropped aspect sizing** (`computeAdaptiveImageCardHeight` + `object-contain`), client-side compression (`compressImageToBlob`), and preserved PNG/WebP transparency when under `1600px` / `1.5 MB`.
- **Voice Memo (`VoiceCardContent.tsx`)**: Audio playback directly on the card alongside editable transcripts.
- **Research (`ResearchCardContent.tsx`)**: Save ChatGPT, Gemini, Claude, Perplexity, or Web outputs with source pills, optional URLs, one-tap copy, and optional media attachments.

### 3. Hardware Sensors, Storage Attachments & Capture Dock
- **Live Camera (`src/hooks/useCamera.ts`, `CameraCaptureModal.tsx`)**: Real-time `getUserMedia` viewfinder, rear/front lens flip (`environment` / `user`), permission diagnostics, and canvas encoding.
- **Voice Recorder (`src/hooks/useMicrophone.ts`, `VoiceRecorderSheet.tsx`)**: `MediaRecorder` capture with pause/resume and a live 18-bar `AudioContext` + `AnalyserNode` frequency waveform.
- **Device Storage & Drag-and-Drop (`CreateCardSheet.tsx`, `CardDetailModal.tsx`, `WallCanvas.tsx`)**: Attach existing photos or audio clips from Android/desktop storage onto the wall or inside Note/Research cards.
- **Clipboard & PWA Intents (`useClipboardImport.ts`, `PasteImportModal.tsx`, `usePWAInstall.ts`)**: Instant research pasting, App Shortcuts (`/?action=camera|voice|paste`), and Android Web Share Target (`/?share=1`).

### 4. Customizable Navigation, Account Hub & Liquid Glass Controls
- **Top Bar (`src/components/TopBar.tsx`)**: Clickable **UR Home** logo, pill search bar, single **Account Hub** capsule (with desktop-only **Gear** Settings shortcut), horizontally swipeable pill navbar, and **Edit Tabs** button (`CustomizeNavModal.tsx`).
- **Bottom Capture Dock (`src/components/BottomCaptureDock.tsx`)**: Floating pill capsule (`GlassLayer`) with `New Card`, `Snap`, `Voice`, `Paste`, and `Attach`.
- **Stateful Glass Controls**: `GlassActionButton` for async feedback (*Build My Starter Wall*, *Sync Now*) and `GlassSlideToConfirm` to prevent accidental local data wipes.

### 5. Local-First Sync, Privacy Vault & Home Widgets Preview
- **Dexie v2 (`src/db/myspaceDb.ts`)**: Offline-first `cards`, `media` blobs, and `settings` storage with `syncStatus` flags and soft-delete `deletedAt` tombstones.
- **Privacy Vault (`src/crypto/vaultCrypto.ts`)**: Passphrase-derived `PBKDF2-SHA256` (150,000 iterations, 16-byte salt) + `AES-256-GCM` encryption kept strictly in memory while unlocked for cards and local media blobs.
- **Supabase Sync (`src/hooks/useAuth.ts`, `src/db/supabaseSync.ts`, `supabase/schema.sql`)**: Google OAuth + Email/Password auth, guest-to-account upload on login, online reconnect sync, Last-Write-Wins (`updatedAt`) reconciliation, JSON backup export, and private `myspace-media` storage protected by Postgres RLS.
- **Home Widgets Preview (`src/components/HomeWidgetsPreview.tsx`)**: Android / OriginOS-style glance preview displaying pinned cards as home-screen widgets.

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
│   │   ├── modals/                   # Account, Settings, CustomizeNav, Camera, Voice, Paste, Create, Detail
│   │   ├── BottomCaptureDock.tsx     # Thumb-friendly pill dock for instant capture
│   │   ├── HomeWidgetsPreview.tsx    # Pinned-cards Android / OriginOS widget preview
│   │   ├── TopBar.tsx                # Clickable home logo, search, Account/Gear & sliding navbar
│   │   ├── WallCanvas.tsx            # Mobile/desktop responsive wall, Fit-All zoom & drop zone
│   │   └── WallCardFrame.tsx         # Draggable / resizable neo-brutalist card shell
│   ├── crypto/vaultCrypto.ts         # PBKDF2-SHA256 + AES-256-GCM client crypto
│   ├── db/
│   │   ├── myspaceDb.ts              # Dexie v2 schema & local card/media serialization
│   │   └── supabaseSync.ts           # Bidirectional LWW push/pull & storage upload
│   ├── hooks/                        # useAuth, useCamera, useMicrophone, useCardsDatabase, etc.
│   ├── lib/supabase.ts               # Optional Supabase client bootstrap
│   ├── types/card.ts                 # TypeScript unions, NavTabConfig & sync/vault models
│   ├── utils/                        # cardDefaults.ts, dateUtils.ts, mediaUtils.ts, navTabs.ts
│   ├── App.tsx                       # App state orchestration, home nav, intents & modals
│   └── index.css                     # Themes, solid utilities, safe-area & corkboard patterns
├── .env.example                      # Optional Supabase credentials template
├── index.html                        # PWA meta tags, viewport-fit=cover & mobile theme config
├── package.json
└── vite.config.ts                    # Vite + Workbox PWA manifest, shortcuts & share_target
```

---

## Setup & Deployment

### 1. Local Setup (Runs Immediately in Guest Mode)

No backend keys are required to run Your Space offline on desktop or phone:

```powershell
# Install dependencies
npm install

# Start development server (binds --host for LAN & Android USB testing)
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

### 2. Testing Locally on an iQOO / Android Phone

Camera (`getUserMedia`), Microphone (`MediaRecorder`), Web Crypto (`crypto.subtle`), OAuth redirects, and Chrome **Add to Home screen** require a **secure context (`localhost` or `HTTPS`)**:

- **USB Debugging (Chrome on Android):**
  ```powershell
  adb reverse tcp:5173 tcp:5173
  ```
  Then open `http://localhost:5173` in Chrome on your Android phone and tap Chrome Menu → **Add to Home screen**.
- **HTTPS Tunnel (Wireless):** Use a temporary HTTPS tunnel (e.g., `cloudflared tunnel --url http://localhost:5173`) to test directly over Wi-Fi.

### 3. Optional Cloud Sync & Auth Setup (Supabase + Vercel)

To enable **Google OAuth**, **Email/Password login**, and multi-device sync:

1. **Create a Supabase Project** at [supabase.com](https://supabase.com) and run the entire [`supabase/schema.sql`](./supabase/schema.sql) file inside the Supabase **SQL Editor**.
2. **Configure Auth Providers**: Enable **Email** and/or **Google** under **Authentication → Providers**, and add `http://localhost:5173` plus your deployed HTTPS origin (e.g., `https://your-app.vercel.app`) under **Authentication → URL Configuration → Redirect URLs**.
3. **Environment Variables**:
   - Locally: copy [`.env.example`](./.env.example) to `.env` (`Copy-Item .env.example .env`) and fill `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
   - On **Vercel**: add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Project Settings → Environment Variables** (`npm run build` / `dist`).

---

## Things to Develop (Roadmap)

The installable Android PWA, hardware capture, responsive mobile/desktop canvas, customizable sliding navbar, themes, and local-first Supabase sync are live. Planned milestones next:

- [ ] **Native Android Home-Screen Widgets (`Jetpack Glance` / TWA or Capacitor)** — Pair the PWA with a Trusted Web Activity / Capacitor Android shell + Kotlin `GlanceAppWidget` so pinned cards from `HomeWidgetsPreview` live directly on the Android / iQOO OriginOS home screen.
- [ ] **Rich Multimedia Web Share Target (`POST` multipart)** — Upgrade `share_target` in `vite.config.ts` and handle `POST` share payloads in a custom Service Worker so images and audio can be shared into Your Space directly from Gallery, ChatGPT, or Voice Recorder.
- [ ] **Cross-Device Privacy Vault Metadata & Media Key Sync** — Replicate vault salt/verifier settings and media `iv`/encryption flags across devices so vault-encrypted photos and voice memos decrypt seamlessly after signing in on a second device.
- [ ] **Daily Focus / Screen-Time Summary Card** — Implement the lightweight Focus & screen-time card type envisioned alongside Streaks and Checklists.
- [ ] **AI Auto-Organization & Semantic Search** — Suggest widget categories, auto-tag pasted research notes, and support semantic/embedding search over saved cards.
- [ ] **Orientation / Ambient Context Adaptation** — Adapt wall column cadence and density dynamically to viewport aspect changes and ambient light preferences.
- [ ] **Automated Unit & E2E Test Suite** — Add Vitest unit tests (`vaultCrypto.ts`, `myspaceDb.ts`, `cardDefaults.ts`, `mediaUtils.ts`, `navTabs.ts`) and Playwright mobile E2E flows.
