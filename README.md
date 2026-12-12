# FitMatch

**One Body. Every Brand. The Right Fit.**

FitMatch is a universal clothing size recommendation platform built with React, TypeScript, Tailwind CSS, Vite, and Supabase PostgreSQL. Users enter their body measurements once and receive transparent, weighted shirt size recommendations across 15 Indian and international fashion brands.

---

## Core Capabilities

- **Landing Page**: Editorial fashion-tech overview, how FitMatch works, why brand sizing differs, 15 supported brands, body-vs-garment explainer, extension preview, and FAQ.
- **Authentication & Multi-Profile Support**: Email registration with explicit measurement-storage consent, sign-in, password reset, and multiple named profiles per account (Men's & Women's).
- **Measurement Profile**: Men's and Women's shirt measurement forms in `cm` or `in`, validation bounds, visual body measurement guide, timestamped measurement history, JSON data export, and profile/record deletion.
- **Weighted Recommendation Engine** (`src/engine/recommend.ts`):
  - Normalizes all inputs to centimetres.
  - Distinguishes `body` ("to-fit") charts from `garment` charts (applying calibrated fit ease for Slim, Regular, Relaxed, and Oversized preferences).
  - Applies configurable category/gender weights across chest/bust, shoulder, neck, sleeve, shirt length, and waist.
  - Flags dimensional conflicts and missing measurements honestly—returning **"Not enough data to recommend a size"** whenever verified brand data or core measurements are missing.
- **15 Supported Brands & Strict Verification**:
  - H&M, Zudio, Westside, Uptownie, Raymond, Zara, Uniqlo, Levi's, Allen Solly, Peter England, Van Heusen, Louis Philippe, ONLY, Vero Moda, Biba.
  - Every verified chart stores source URL, measurement type (`body` or `garment`), and verification date. Unverified brands (e.g., Zudio) remain `pending_verification` until approved in the Admin Dashboard.
- **Admin Dashboard**: Manage brands, upload CSV size charts, create draft charts, approve & verify charts with version history snapshots, manage clothing categories, and audit user fit feedback.
- **Chrome Extension (Manifest V3)**: Unpacked extension scaffold in `extension/` plus shared Supabase Edge Function in `supabase/functions/recommend-size/index.ts`.

---

## Project Structure

```text
├── extension/                    # Chrome Extension Manifest V3 scaffold
├── supabase/
│   ├── migrations/001_initial_schema.sql
│   ├── seed.sql
│   └── functions/recommend-size/index.ts
├── src/
│   ├── components/               # Navbar, Footer, Logo, RecommendationCard, MeasurementGuideModal
│   ├── context/FitMatchContext.tsx
│   ├── data/brandsSeed.ts        # 15 brands & sourced size chart dataset
│   ├── engine/                   # Configurable weights & recommendation algorithm
│   ├── lib/                      # Supabase client & cm/in unit helpers
│   ├── pages/                    # Landing, Auth, Measurements, Dashboard, FindMySize, Compare, Admin, Extension, Legal
│   ├── services/dataService.ts   # Auth, CSV import, JSON export, Supabase/local fallback
│   └── types/fitmatch.ts
└── tests/recommend.test.ts       # Vitest unit tests
```

---

## Setup & Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Supabase (Optional for Local Preview, Required for Production)

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql` and `supabase/seed.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and populate your public client keys (never put `service_role` keys in frontend code):

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

> When `.env` is not configured, FitMatch runs in **Local Browser Session Mode** with localStorage persistence and clearly marked demo profiles (`demo@fitmatch.in` / `admin@fitmatch.in`).

### 3. Run Development Server, Tests & Build

```bash
npm run dev      # Start Vite dev server
npm run test     # Run Vitest recommendation & unit tests
npm run build    # Type-check and build production bundle
```

### 4. Load Chrome Extension (Manifest V3)

1. Open `chrome://extensions` in Chrome and enable **Developer mode**.
2. Click **Load unpacked** and select the `extension/` folder.
