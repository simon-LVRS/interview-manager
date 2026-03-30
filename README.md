# Interview Manager

An internal tool for managing customer interview pipelines. Import customers from Google Sheets, track them through a 5-stage kanban board, send outreach emails via Gmail with daily rate limits, and schedule interviews using your Google Calendar availability.

---

## Features

- **5-stage pipeline kanban** — New → Email Sent → Replied → Scheduled → Interviewed (drag & drop to move customers)
- **Google Sheets import** — paste a sheet URL, map columns, and bulk-import customers
- **Gmail email sending** — compose and send emails directly, with a configurable daily send limit
- **Calendar-aware scheduling** — view your free slots from Google Calendar and create interview events (with Google Meet links) in one click
- **Customer detail view** — full email history, interview records, editable fields
- **Settings** — configure daily email cap, interview duration, calendar ID, and email template

---

## Tech stack

- **Next.js 14** (App Router)
- **Prisma + SQLite** (local database, zero config)
- **NextAuth.js** with Google OAuth
- **Google APIs**: Gmail, Google Calendar, Google Sheets
- **Tailwind CSS**
- **@hello-pangea/dnd** for drag-and-drop

---

## Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/interview-manager.git
cd interview-manager
npm install
```

### 2. Create a Google Cloud project

1. Go to [console.cloud.google.com](https://console.cloud.google.com) and create a new project.
2. Enable these APIs:
   - **Gmail API**
   - **Google Calendar API**
   - **Google Sheets API**
3. Go to **APIs & Services → Credentials → Create credentials → OAuth 2.0 Client ID**
   - Application type: **Web application**
   - Authorised redirect URI: `http://localhost:3000/api/auth/callback/google`
4. Copy the **Client ID** and **Client Secret**.

> **Important – OAuth consent screen**: Add yourself as a test user while the app is in "Testing" mode. Add all three scopes (Gmail send, Calendar, Sheets).

### 3. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```env
DATABASE_URL="file:./dev.db"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="run: openssl rand -base64 32"
GOOGLE_CLIENT_ID="your-client-id"
GOOGLE_CLIENT_SECRET="your-client-secret"
```

### 4. Initialise the database

```bash
npm run db:push
```

This creates the SQLite file and all tables.

### 5. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with your Google account.

---

## Usage

### Importing customers

1. Go to **Import** in the top nav.
2. Paste your Google Sheet URL (the sheet must be accessible by your Google account).
3. Click **Preview** — the tool auto-detects column positions for name, email, company, etc.
4. Adjust the column mapping if needed and click **Import customers**.

### Managing the pipeline

- The main page is the kanban board with 5 columns.
- **Drag a card** between columns to change stage.
- **Click a card** to open the customer detail modal.

### Sending emails

1. Open a customer's detail modal.
2. Go to the **Send Email** tab.
3. Write your message (the default template from Settings is pre-filled).
4. The rate limit bar shows how many emails you've sent today vs. your cap.

### Scheduling interviews

1. Open a customer modal → **Schedule** tab.
2. Browse weekly free slots derived from your Google Calendar.
3. Click a time slot and confirm — a Google Calendar event with a Meet link is created automatically.
4. The customer moves to **Scheduled** stage.

### Settings

- **Max emails/day** — hard cap on outgoing emails (resets at UTC midnight).
- **Calendar ID** — use `primary` or find your calendar ID in Google Calendar settings.
- **Interview duration** — how long each interview slot should be (default 30 min).
- **Email template** — default body prefilled in the composer. Use `{{name}}` for the customer's name.

---

## Deployment (optional)

The app can be deployed to [Vercel](https://vercel.com) with one command:

```bash
npx vercel
```

For production, swap SQLite for PostgreSQL by updating `prisma/schema.prisma` (change provider to `postgresql`) and setting `DATABASE_URL` to a Postgres connection string (e.g. from [Neon](https://neon.tech) or [Supabase](https://supabase.com)).

---

## Project structure

```
interview-manager/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/   # Google OAuth
│   │   ├── customers/            # CRUD
│   │   ├── email/                # Send via Gmail, rate limit
│   │   ├── import/               # Google Sheets ingestion
│   │   ├── calendar/
│   │   │   ├── slots/            # Free slot calculation
│   │   │   └── schedule/         # Create calendar event
│   │   └── settings/             # App config
│   ├── import/                   # Import page
│   ├── new/                      # Add customer page
│   ├── settings/                 # Settings page
│   └── page.tsx                  # Kanban board (home)
├── components/
│   ├── KanbanBoard.tsx
│   ├── CustomerCard.tsx
│   ├── CustomerModal.tsx
│   ├── EmailComposer.tsx
│   ├── InterviewScheduler.tsx
│   ├── Navbar.tsx
│   └── StageTag.tsx
├── lib/
│   ├── prisma.ts                 # Prisma singleton
│   ├── google.ts                 # Google API helpers
│   ├── email-limiter.ts          # Daily rate limit logic
│   └── slots.ts                  # Free slot computation
└── prisma/
    └── schema.prisma             # SQLite schema
```
