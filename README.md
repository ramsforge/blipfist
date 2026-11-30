<div align="center">

<img src="public/brand/blipfist-banner.jpg" alt="Blipfist — Track, Rank, Review" width="760" />

<br />

# BLIPFIST

**Track, Rate & Review Video Games — S to F.**

An open-source, self-hostable game tracking journal, S–F tier list platform, and 5-axis review community inspired by **[BlipList](https://bliplist.com/)**.

[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-00D2BE?style=for-the-badge)](./LICENSE)

</div>

---

## Attribution

**Blipfist** is an open-source implementation inspired by **[BlipList](https://bliplist.com/)**. Full credit goes to the BlipList team for pioneering the S–F tier-first game ranking format, five-pillar radar ratings, series tier boards, and retro-arcade community aesthetic.

---

## Showcase

<table>
  <tr>
    <td width="50%">
      <strong>Home — Daily Debate, Hero & Spotlight</strong>
      <br /><br />
      <img src="docs/screenshots/home.png" alt="Blipfist Home Page" />
    </td>
    <td width="50%">
      <strong>Game Detail — Verdict, Status Strip & Metadata</strong>
      <br /><br />
      <img src="docs/screenshots/game-detail.png" alt="Blipfist Game Detail Page" />
    </td>
  </tr>
  <tr>
    <td width="50%">
      <strong>Community 5-Axis Radar & S–F Distribution</strong>
      <br /><br />
      <img src="docs/screenshots/community-radar.png" alt="Blipfist Community 5-Axis Radar" />
    </td>
    <td width="50%">
      <strong>Series Tier Lists — Stacked S–F Boards</strong>
      <br /><br />
      <img src="docs/screenshots/tier-lists.png" alt="Blipfist Series Tier Lists" />
    </td>
  </tr>
</table>

<details>
<summary>More screenshots — Full Games Catalog</summary>
<br />
<img src="docs/screenshots/games.png" alt="Blipfist Games Catalog" />
</details>

---

## Features

- **S–F Tier Ranking Engine:** Drop any game into `S` through `F` tiers (`S=5, A=4, B=3, C=2, D=1, F=0`). Community tiers compute the arithmetic mean rounded to the nearest tier (`.5` ties round up).
- **5-Axis Radar Breakdown:** Score **Story**, **Gameplay**, **Graphics**, **Sound**, and **Performance** (`0–10`) with live SVG pentagon charts for individual reviews, user profiles, and community averages.
- **7-Status Library Tracking:** Track `Plan to Play`, `Backlog`, `Playing`, `Completed`, `100% Completed`, `On Hold`, and `Dropped` alongside platform and ownership metadata.
- **Series Tier Boards & Daily Debates:** Community-driven `S`–`F` franchise boards (`/tier-lists/[slug]`) and interactive daily debates (`/d/[slug]`) with live voting.
- **Curated Lists & Social Feed:** Build numbered game lists with 2×2 cover collages and per-game notes, follow players, like reviews/lists, and post nested comment replies. Spoiler-tagged reviews blur behind a reveal prompt.
- **Catalog Filters, Search & Game Requests:** Filter by genres, platforms, release years, minimum tier, release status, and ESRB rating, plus cross-entity search (`/search`) and missing-game requests.
- **Live PC Deals Cache:** Keyless [CheapShark](https://www.cheapshark.com/) integration caches storefront deals (Steam, GOG, Epic, GameBillet, Green Man Gaming) in PostgreSQL with multi-region currency conversion.
- **Arcade Audio & Randomizer:** Built-in Web Audio chiptune synth (`Mute sounds` toggle in header) and the **Insert Coin** random game spinner.
- **Production Auth:** Auth.js v5 with Prisma Adapter supporting `bcryptjs` email/password credentials, password-reset tokens, rate limiting, optional Cloudflare Turnstile verification, and Google/Discord OAuth.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework** | Next.js 16 (App Router, Turbopack, TypeScript) |
| **Styling & Fonts** | Tailwind CSS v4, Press Start 2P, Space Grotesk, Kenney Future (CC0) |
| **Database & ORM** | PostgreSQL 17, Prisma ORM 6 |
| **Authentication** | Auth.js v5 (`next-auth`), `@auth/prisma-adapter`, `bcryptjs`, Zod |
| **External APIs** | CheapShark Deals API (keyless), optional RAWG Catalog Sync |
| **Testing** | Vitest (unit), Playwright (E2E), ESLint 9, TypeScript |

---

## Getting Started

### Prerequisites

- **Node.js** `20+` (tested on `v24.22.1`)
- **PostgreSQL** `15+` (local instance, Docker, or hosted Neon/Supabase)

### Local Setup

1. **Clone the repository and install dependencies:**
   ```bash
   git clone https://github.com/ramsforge/blipfist.git
   cd blipfist
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Set `DATABASE_URL` to your PostgreSQL connection string and generate a random `AUTH_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

3. **Push the Prisma schema and seed the catalog:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
   *(On Windows PowerShell with script execution restricted, use `npm.cmd` and `npx.cmd`.)*

4. **Start the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Running with Docker

Run both PostgreSQL 17 and the Next.js production server using Docker Compose:

```bash
docker compose up -d --build
```

To populate the initial game catalog, series tier boards, and community seed data inside the running container:

```bash
docker compose exec app npm run db:seed
```

---

## Environment Variables

See [`.env.example`](./.env.example) for the full template:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `AUTH_SECRET` | Yes | Auth.js v5 encryption/signing secret |
| `AUTH_URL` | Yes | Canonical base URL (`http://localhost:3000`) |
| `AUTH_GOOGLE_ID` / `SECRET` | No | Enables Google OAuth on `/login` and `/signup` |
| `AUTH_DISCORD_ID` / `SECRET` | No | Enables Discord OAuth on `/login` and `/signup` |
| `RAWG_API_KEY` | No | Auto-imports searched games not in local DB |
| `TURNSTILE_SECRET_KEY` | No | Enables Cloudflare Turnstile verification |
| `RESEND_API_KEY` | No | Sends verification & password-reset emails |

---

## Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Next.js development server with Turbopack |
| `npm run build` | Build production bundle |
| `npm run start` | Start production Next.js server |
| `npm run lint` | Run ESLint across workspace |
| `npm run typecheck` | Run TypeScript compiler check (`tsc --noEmit`) |
| `npm test` | Run Vitest unit tests |
| `npm run test:e2e` | Run Playwright end-to-end test suite |
| `npm run db:seed` | Seed games, cover SVGs, series, lists, reviews, and debates |

---

## License

Licensed under the **GNU General Public License v3.0** — see [`LICENSE`](./LICENSE) for the full text.
