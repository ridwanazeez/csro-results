# CSRO Results Generator

## Project Overview

Single-page Vue 3 application for formatting Assetto Corsa racing server results (JSON) into readable tables and championship standings for CSRO (Caribbean Sim Racing Organization) admins. Built with Vue 3 Options API, TailwindCSS, VueUse, html2canvas-pro, Supabase, and Vite. Deployed to GitHub Pages at the `/csro-results/` base path.

## Skill Usage

- **Invoke the `frontend-design`, `ui-ux-pro-max` and `design-taste-frontend` (taste) skills, whichever are installed,** before UI/UX work or writing any frontend code, every session, no exceptions.
- **Use the `lavish` skill for design work, when it is installed:** show mockups before building (several options when there's a real choice to make, one otherwise).

## Helpers

- You can use the `.json` files in the `files` directory to give dummy data to help test the app.

## Architecture & Data Flow

### Files

- **App.vue** — password, events, uploads, saving, and which view is open. All state lives here
- **components/ResultsTable.vue** — one result: inline edits, reorder, driver dialog
- **components/StandingsView.vue** — driver, team and country totals for the event
- **components/BrandingView.vue** — titles and logos, with a live preview of the image header
- **components/SideNav.vue** — the menu: views, saved results grouped by round, dark mode, lock
- **components/PageBanner.vue** — the black and gold header, on the page and on saved images
- **components/StartScreen.vue**, **AppDialog.vue** (native `<dialog>`), **EditableText.vue**, **NationFlag.vue**
- **results.js** — points, standings, car and round names. **time.js** — time formatting. **nations.js** — country codes, names, flags
- **db.js** — the only place that talks to Supabase. **screenshot.js** — saves an element as a PNG

### Data

Results are in Supabase, behind one shared password, grouped into events. The tables have RLS on and no policies; every read and write is a `csro_*` function in `supabase/schema.sql` that checks the password. localStorage only holds this device's password, open event, open result and dark mode.

### Saving: read before touching

- Edits to a saved result save at once. A new upload stays on screen until it is given a name
- **`storeResult` copies the data, titles, event and result id before it waits its turn.** Reading them from `this` after an `await` once overwrote one result with another, because the user had opened a different one meanwhile
- All writes go through `write()`, which runs them one at a time
- Typed settings are written 800ms after the last key. Call `flushSettings()` before changing what is open
- `currentData` is edited in place by ResultsTable; `resultKey` is bumped only when it is swapped

## Critical Domain Logic

### Times (time.js)

- Assetto Corsa times are integer milliseconds. `formatTime` gives `M:SS.mmm` (`SS.mmm` under a minute), always with three-digit milliseconds. **Do not** use `Date` objects for them
- `999999999` means no timed lap and shows as `-`
- Gap (qualifying only) is best lap minus P1's best lap

### Points and standings (results.js)

- `[25, 18, 15, 12, 10, 8, 6, 4, 2, 1]` for positions 1–10, then 0
- Only `RACE` results count. Edits in Standings are stored as differences (`"driver:Name"` → points), so later races still add on top
- Edited cells are stored on the row as `customPoints`, `customBestLap`, `customGap`, `customLaps`, `customTotalTime` and win over the calculated value. Clearing a cell deletes the edit

## Development Workflows

### Build & Dev

```bash
npm run dev        # Vite dev server (default: http://localhost:5173)
npm run build      # Production build for /csro-results/ base path
npm run preview    # Preview production build
```

### Code Quality

```bash
npm test           # Times, names, points and standings (node --test)
npm run lint       # ESLint with auto-fix (Vue 3 + Prettier config)
npm run format     # Prettier on src/ directory
```

### Deployment

GitHub Pages deployment assumes:

- Base path: `/csro-results/` (set in `vite.config.js`)
- Static files in `public/images/` (`csro-logo.png` referenced)

## Key Conventions

### Styling

- The look matches the CSRO portal (`~/projects/csro/csro-ui`): black menu and banner, gold diagonal cut, flat tables, Archivo, sentence case, nothing under 14px
- Tailwind 4, configured in `src/assets/main.css` (there is no `tailwind.config.js`). **Use the colour tokens defined there** (`bg-band`, `text-muted`, `border-rule`…), never a hex value or a stock colour. They switch with dark mode, so no `dark:` classes
- Shared utilities: `btn`, `field`, `type-display`
- `exporting:` styles apply only to the saved image (and the Branding preview). Leave controls out of the image with `data-html2canvas-ignore`

### File Structure

- Components: Single-file Vue components (`.vue`) in `src/components/`
- Assets: `public/images/` for static images (deployed as-is)
- Path alias: `@` → `src/` (`vite.config.js`)

### Vue Patterns

- **Options API exclusively** — no `<script setup>` or Composition API
- Exception: `setup()` in SideNav.vue for VueUse's `useDark` and `useToggle`
- Props: Always define with `type` and `default`
- Reactivity: Standard `data()` return objects; avoid refs
- Conditional rendering: `v-if` for feature toggles (e.g., uploaded state, qualifying vs. race)

## Integration Points

- **Assetto Corsa JSON**: `Type` (`QUALIFY`, `RACE`), `Date`, `EventName`, `Result[]` (`DriverName`, `CarId`, `BestLap`, `TotalTime`), `Laps[]` (`DriverName`), `Cars[]` (`CarId`, `Model`, `Driver.Name/Team/Nation`). `Laps` and `Cars` can be null
- **html2canvas-pro**: draws the saved image from its own copy of the page, 1160px wide on any device. It ignores `font-stretch`
- **Logos**: scaled to 800px and stored in the event's settings as data URLs

## Common Gotchas

1. Asset paths must work under the `/csro-results/` base path
2. The country list is limited to CSRO's region (`nations.js`)
3. A build without the Supabase variables shows "Database not connected"; the deploy workflow refuses it
4. Free Supabase projects pause when idle; `keep-supabase-awake.yml` prevents that
