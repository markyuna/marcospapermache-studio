# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm run dev       # Start dev server (Turbopack)
npm run build     # Production build
npm run lint      # ESLint
npm run start     # Start production server
```

Prisma client is auto-generated on `postinstall`. Regenerate manually with `npx prisma generate`.

## Architecture

### Stack

- **Framework:** Next.js (App Router) + React 19
- **Database/ORM:** PostgreSQL via Supabase + Prisma 7 (client output at `src/generated/prisma/client`)
- **Auth:** Supabase Auth — session stored in cookies, validated server-side
- **Styling:** Tailwind CSS 4 (PostCSS), Framer Motion
- **UI:** shadcn/ui + Radix UI primitives in `src/components/ui/`
- **Forms:** React Hook Form + Zod 4
- **i18n:** next-intl — 3 locales: `fr` (default), `en`, `es`
- **AI:** OpenAI (DALL-E 3 image generation)
- **Analytics:** first-party, cookieless (see Analytics below) + Vercel Analytics / Speed Insights
- **Email:** Resend with React Email templates
- **File uploads:** Supabase Storage (images uploaded server-side)

### Routing

All public pages live under `src/app/[locale]/` — the `[locale]` segment is always present. `src/app/page.tsx` just redirects to the default locale.

Admin pages live under `src/app/admin/`. Protected admin pages are inside the `(protected)` route group. Every protected page calls `requireAdminPageAccess()` from `src/lib/admin-auth.ts` which checks the Supabase session and verifies the user email is in the `ADMIN_EMAILS` env var.

### API Routes (`src/app/api/`)

Public:
- `GET /api/artworks` — gallery listing
- `POST /api/commandes` — submit a custom order (sends email via Resend)
- `GET /api/commandes/token` — signed token the order form must send back (anti-spam)
- `GET /api/user/commande-defaults` — signed-in customer's details, to prefill the order form on static pages
- `GET /api/user/role` — whether the signed-in user is an admin (shows the admin link in the account menu)
- `POST /api/generate-image` — OpenAI image generation (DALL-E 3)
- `GET /api/health` — health check
- `POST /api/analytics/collect` — first-party analytics beacon (page views, engagement, events)
- `GET /api/assistant/artworks?locale=` — localized sculpture facts for the site assistant

Admin (all require `requireAdmin()` from `src/lib/admin-auth.ts`):
- `/api/admin/artworks` — artwork CRUD. `PATCH` takes `{ changes, expected }`: only the changed fields are written, and a field stored since the page was opened returns 409 (`src/lib/artwork-fields.ts`; add new editable columns there)
- `/api/admin/artworks/[id]/images` — image upload/delete per artwork
- `/api/admin/artworks/[id]/cutout` — upload/delete the transparent cut-out used by "Voir chez moi"
- `/api/admin/commandes/[id]` — order detail & status updates
- `/api/admin/analytics/realtime` — live visitors + latest visits (polled by the dashboard)
- `/api/admin/analytics/sessions/[id]` — page-by-page journey of one visit
- `/api/admin/analytics/export` — CSV export of visits for the current period/filters

### Auth Flow

`src/lib/supabase/server.ts` — Supabase client with cookie storage (for server components/routes).
`src/lib/supabase.ts` — Supabase admin client with service role key (no session, for DB writes).
`src/lib/admin-auth.ts` — `requireAdmin()` for API routes, `requireAdminPageAccess()` for page components.

### Data Models (Prisma)

- `Artwork` — gallery items (slug, title, description, imageUrl, category, tags, featured)
- `AIImage` — DALL-E generated images
- `Order` — customer commandes (name, email, description, optional imageUrl/budget/dimensions, status)
- `AnalyticsSession` / `AnalyticsEvent` — first-party analytics (tables created by `supabase/analytics.sql`)

### Analytics

Cookieless, first-party audience measurement (replaced Microsoft Clarity):

- `src/components/analytics/AnalyticsTracker.tsx` (mounted in the locale layout) sends page views, engaged time, scroll depth and automatic clicks (outbound, mailto, tel, downloads, `data-analytics="label"` → `cta_click`).
- Custom events: `track("event_name", props)` from `src/lib/analytics/track.ts`; known names and labels live in `EVENT_CATALOG` (`src/lib/analytics/shared.ts`).
- Ingestion: `src/lib/analytics/collect.ts` — daily-rotating visitor hash (no IP/UA stored), 30-min sessions, bots dropped. Recording is off in dev and on Vercel previews unless `ANALYTICS_ENABLED=1`.
- Dashboard queries: `src/lib/analytics/dashboard.ts`; UI in `src/components/admin/analytics/`. Period/filters are URL search params on `/admin/analytics`.
- Admin browsers are excluded via the `mp_analytics_ignore` localStorage flag (set automatically on admin pages, toggle on the Analytics page).

### Anti-spam (order form)

`src/lib/anti-spam.ts`: signed form token, honeypot, rate limits (3/day per email, 5/hour per IP per instance) and content scoring. Suspicious requests are stored with status `spam` without any email; the admin finds them under the "Spam" filter and can restore them by changing the status.

### "Voir chez moi" (room preview)

On a sculpture page, visitors place the piece on a photo of their own room (`src/components/sculptures/room-preview/`). The photo never leaves the browser; the composite is rendered client-side for download/share.

- Needs a transparent cut-out per artwork (`artworks.cutout_url`, columns added by `supabase/room_preview.sql`), uploaded from the admin artwork page. The API trims empty margins, so the image is the sculpture's bounding box. No cut-out → no button.
- "Taille réelle": the visitor marks an object of known length; the real height comes from the free-text `dimensions` field, disambiguated by the cut-out's aspect ratio (`src/lib/room-preview/dimensions.ts`).

### Site assistant ("L'aide de l'atelier")

Scripted guide mounted in the locale layout (`src/components/assistant/`): no AI, no free text.

- `src/lib/assistant/flow.ts` maps pages to messages and messages to the choices offered next; texts are under `Assistant` in `src/messages`.
- `src/lib/assistant/store.ts` keeps the conversation in sessionStorage; closing a teaser mutes it for the visit.
- "Recreate it with AI": prepared prompts in `src/data/artwork-prompts.ts` (3 languages, 500 chars max, plus generator options); pieces missing there get one built from their record (`src/lib/assistant/recreate.ts`). It opens `/create?prompt=…` prefilled and never generates by itself. Pieces mounted on glass use `frameGlass: true` (`&frameGlass=1`): without it the generator asks for an open frame with no glass.
- Sculpture facts (materials, `story_content`, availability) come from the `artworks` table; without a story it tells the shared technique. All pieces: cardboard structure, pulp of egg cartons + white glue + glycerine (cornstarch added for a finer pulp on finishing details), liquid gesso, sanding, paint. Never clay.

### i18n

Locale routing is handled by next-intl middleware. Translation files: `src/messages/{fr,en,es}.json`. Use `getTranslations()` (server) or `useTranslations()` (client). Navigation helpers in `src/i18n/navigation.ts` provide locale-aware `<Link>` and `redirect`.

### Environment Variables

| Variable | Purpose |
|---|---|
| `OPENAI_API_KEY` | DALL-E image generation |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Client-side Supabase key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side admin DB access |
| `DATABASE_URL` | PostgreSQL pooler connection string |
| `RESEND_API_KEY` / `RESEND_FROM_EMAIL` / `RESEND_TO_EMAIL` | Transactional email |
| `ADMIN_EMAILS` | Comma-separated list of allowed admin emails |
| `ANTI_SPAM_SECRET` | Signs the order form token (falls back to `SUPABASE_SERVICE_ROLE_KEY`) |
| `ANALYTICS_SALT` | Secret for the daily visitor hash (falls back to `SUPABASE_SERVICE_ROLE_KEY`) |
| `ANALYTICS_ENABLED` | `1` forces analytics recording (e.g. in dev), `0` disables it |
