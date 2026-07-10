# Ed-Admin Requests

A small full-stack web app for collecting and managing education-administration requests.

- **Public form** at `/` — anyone can submit a request (name, email, type, priority, description, attachments).
- **Admin dashboard** at `/dashboard` — list, search, filter by status/type, view details, change status.
- **Auth** with email + password (NextAuth credentials provider, bcrypt-hashed passwords).
- **SQLite** for storage via Prisma (no external database to set up).
- File attachments saved to `public/uploads/`.

## Tech stack

Next.js 14 (App Router) · React 18 · TypeScript · Tailwind CSS · Prisma · SQLite · NextAuth.

## Quick start

```bash
# 1. Install dependencies
npm install

# 2. Set up environment variables
#    Prisma reads .env (NOT .env.local), so put your config there.
cp .env.example .env
# then edit .env and replace NEXTAUTH_SECRET with a random string:
#   openssl rand -base64 32

# 3. Create the database
npx prisma db push

# 4. Run the dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## First-time setup

1. Visit [http://localhost:3000/register](http://localhost:3000/register) and create the first admin account. The first registered user automatically becomes a super-admin.
2. After that, you can lock down registration by setting `ALLOW_REGISTRATION="false"` in `.env.local` and restarting the server.
3. Submit a test request from the public form at `/`, then sign in at `/login` and confirm it appears on the dashboard.

## How it works

- Public users hit the home page (`/`) and submit `multipart/form-data` to `POST /api/requests`. Files land in `public/uploads/` and rows go into the `Request` and `Attachment` tables.
- Admins sign in at `/login`. The session is a JWT issued by NextAuth.
- The dashboard at `/dashboard` (server-side gated by the layout) calls `GET /api/requests` for paginated, filtered results plus aggregated stats.
- Status changes go through `PATCH /api/requests/[id]`.

## Project layout

```
src/
  app/
    api/
      auth/[...nextauth]/route.ts   NextAuth handler
      register/route.ts             Admin sign-up (gated)
      requests/route.ts             POST (public) + GET (admin) requests
      requests/[id]/route.ts        PATCH status/priority
    dashboard/
      layout.tsx                    Auth gate + header
      page.tsx                      Renders <Dashboard/>
    login/page.tsx
    register/page.tsx
    page.tsx                        Public submission form
  components/
    Dashboard.tsx                   Table, filters, drawer
    RequestForm.tsx                 Public form
    StatsCards.tsx
    StatusBadge.tsx                 Status + Priority pills
    SignOutButton.tsx
    Providers.tsx                   <SessionProvider/>
  lib/
    auth.ts                         NextAuth options
    prisma.ts                       Prisma singleton
    constants.ts                    Request types, priorities, statuses
prisma/
  schema.prisma                     User / Request / Attachment models
public/uploads/                     Uploaded attachment files
```

## Customization

- **Request types & priorities** live in `src/lib/constants.ts`. Edit them and Prisma is happy — the columns are plain strings, not enums.
- **Upload limits** are also in `src/lib/constants.ts` (`MAX_UPLOAD_BYTES`, `MAX_UPLOADS_PER_REQUEST`).
- **Email when resolved** — when an admin flips a request's status to `Resolved`, the requester is emailed at the address they submitted. Fill in `SMTP_HOST`, `SMTP_USER`, and `SMTP_PASS` in `.env`. If those are blank the email is silently skipped (so the dev environment still works without SMTP).
- **Switching to Postgres** for production: change `provider = "postgresql"` in `prisma/schema.prisma`, set `DATABASE_URL`, and run `npx prisma migrate dev`.

## Production build

```bash
npm run build
npm start
```

For a real deployment, move attachment storage off the local disk (S3, R2, etc.) and put the database somewhere persistent.

## Security notes

- Passwords are hashed with bcrypt (cost 10).
- Registration is gated by `ALLOW_REGISTRATION` once the first user exists. Keep it `false` in production.
- The `/api/requests` `GET` and `/api/requests/[id]` `PATCH`/`GET` endpoints require an authenticated session.
- Uploaded files are renamed to random tokens on disk, but they're served from `public/uploads/` and are URL-guessable if someone has the stored name. For sensitive attachments, gate downloads behind an authenticated route instead.
