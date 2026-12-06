# Judging Console: Design Notes

Console-style UI (in the spirit of infrastructure dashboards like Cloudflare's): dense, table-first, neutral, with square corners everywhere.

## Layout
- **Sign-in page** (`#/`, the root): event panel on the left, topped by a large lockup (the mark beside the small-caps serif name), (name, live counts from `/api/overview`); on the right, a 2×2 grid of role tiles (Organizer, Judge, Sponsor, Competitor), a search box and the list of people in that role. Clicking a person signs in as them immediately. Under the counts: a live row-count panel (`/api/rows`, expands per table) and an "Explore the project" row: Managerial questions and ERD open in wide drawers, The case opens `/assets/case.pdf` (from `frontend/public/assets/`). There are no credentials; it's a demo of the data. Organizer pages remember the organizer in localStorage, and the other roles carry the person's id in the URL.
- **Sidebar** (248px, full height, white): the mark ("WICC" in IBM Plex Serif between two fine rules, white on deep purple `#331A5E`, like a nameplate; same artwork as `public/favicon.svg`) beside the name in small-caps serif (`BrandName`), the signed-in person with a "Switch account" link back to sign-in, nav grouped under Competition / Partners / Operations / Analytics. The active item gets a green tint and a 3px left bar. API status and the database name sit at the bottom. On small screens it becomes a slide-over menu.
- **Top bar** (56px): breadcrumb (event › page, plus the tables that page reads from), global search (`/` to focus), account tile.
- **Content**: max 1440px; page header, then stat tiles, cards and tables. Record details open in a right-hand drawer, and the URL changes to `#/page/<id>` so drawers can be linked to.

## Tokens (`tailwind.config.ts`)
- **Neutrals:** canvas `#F2F3F5`, surface `#FFFFFF`, sunken `#F7F8F9`; lines `#DADDE2` / `#E8EAED` / `#B9BEC6`.
- **Ink:** `#1D2125`, muted `#545B64`, faint `#858C96`.
- **Action green `#0F7A3D`** (hover `#0A5C2D`, tint `#E8F5EC`): links, primary buttons, active nav, charts. **Brand green `#22A354`** (dark `#15803D`): highlight stat, secondary charts, the mark's base band. **Deep Western purple `#331A5E`**: the mark only, never the UI.
- **Status:** ok `#15803D` (green, same family as the brand), warn (slate, for pending) `#4B5563`, bad `#C2272D`, each with a soft tint.
- **Radius:** `0` everywhere (Tailwind's radius scale is overridden). The only exception is tiny status dots (`rounded-full`).

## Type
- **IBM Plex Sans** (400–700) for the UI, **IBM Plex Mono** for SQL, IDs and table names, and **IBM Plex Serif** (600, small caps) only for the event name beside the mark.
- Tabular numerals in numeric columns. Uppercase 11px labels for column headers and stat labels.

## Components (`src/ui.tsx`)
`PageHeader`, `Card`, `Stat`, `Badge`, `Button`, `Segmented`, `DataTable`, `Meter`, `BarChart`, `Drawer`, `Loading`, `ErrorBox`.
