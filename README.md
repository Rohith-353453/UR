# Your Space (MySpace)

**Your phone, finally organized around you.**

Your Space is a refined neo-brutalist personal wall and digital corkboard Progressive Web App (PWA) for mobile phones (iQOO Origin OS / Android) and desktop browsers. It combines an **offline-first IndexedDB core** with **optional Supabase Auth + Postgres + Storage sync** and **client-side AES-256-GCM encryption**.

---

## Architecture Overview (Auth + Local IndexedDB + Supabase Sync)

1. **Local-First Source of Truth (`src/db/myspaceDb.ts`, `src/hooks/useCardsDatabase.ts`)**:
   - All creates, edits, drags, resizes, checklists, streaks, camera snaps, and voice memos write instantaneously to local **IndexedDB** via **Dexie v2**.
   - Every local mutation is stamped with `syncStatus: 'pending'` and `updatedAt` (epoch ms), and deletes in synced accounts record a soft-delete `deletedAt` tombstone.
2. **Authentication (`src/hooks/useAuth.ts`, `src/components/modals/AccountModal.tsx`)**:
   - Powered by **Supabase Auth**: **Google OAuth** and **Email + Password** sign-in/sign-up.
   - **Guest Mode** works completely offline without any account. When a guest signs in later, local cards are automatically uploaded into their private cloud account.
3. **Bidirectional Sync Engine (`src/db/supabaseSync.ts`)**:
   - Automatically triggers on login, reconnection (`online` event), or debounced local edits when signed in and online.
   - Pushes pending local cards + media blobs (`photo` / `voice` to the private `myspace-media` storage bucket), clears synced delete tombstones, and pulls remote updates using Last-Write-Wins (`updatedAt`).
4. **Privacy & Security**:
   - Traffic is encrypted in transit over HTTPS/TLS.
   - Remote database rows and storage files are isolated per user via strict **Supabase Row Level Security (RLS)** (`auth.uid() = user_id`).
   - Cards encrypted in the local **Privacy Vault** (`src/crypto/vaultCrypto.ts`) are sealed client-side with **PBKDF2-SHA256 + AES-256-GCM** before hitting IndexedDB or Supabase.

---

## Step-by-Step Supabase Setup

1. **Create a Supabase Project**:
   - Go to [https://supabase.com](https://supabase.com) and create a new project.
2. **Run the SQL Schema & RLS Policies**:
   - Open **SQL Editor** in your Supabase dashboard.
   - Copy and run the entire contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - This creates `public.profiles`, `public.cards`, `public.user_preferences`, the auto-profile trigger, the private `myspace-media` storage bucket, and all per-user RLS policies.
3. **Enable Authentication Providers**:
   - In Supabase Dashboard → **Authentication → Providers**:
     - **Email**: enabled by default (configure confirm-email behavior as desired).
     - **Google**: enable Google OAuth, add your Google Cloud OAuth Client ID & Secret, and copy Supabase's callback URL into your Google Cloud Console Authorized Redirect URIs.
   - Under **Authentication → URL Configuration**, add `http://localhost:5173` (and your deployed HTTPS URL) to **Redirect URLs**.
4. **Connect Your Local App**:
   - Copy `.env.example` to `.env`:
     ```powershell
     Copy-Item .env.example .env
     ```
   - Fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` from **Project Settings → API** in Supabase.

---

## Local Development & Production Build

```powershell
# Install dependencies
npm install

# Run dev server (accessible on localhost & LAN)
npm run dev

# Typecheck & build production PWA bundle
npm run typecheck
npm run build

# Preview production PWA locally
npm run preview
```

> **Testing on an iQOO / Android phone:** Forward port `5173` over USB with `adb reverse tcp:5173 tcp:5173` and open `http://localhost:5173` in Chrome, or tunnel over HTTPS (`cloudflared tunnel --url http://localhost:5173`) so Camera, Microphone, OAuth redirects, and PWA installation all work cleanly.
