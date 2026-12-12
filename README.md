<div align="center">

# CareNote AI

**AI Care Note Summarizer**: caregivers log daily notes about elderly residents, and families receive short, compassionate summaries in English and Japanese.

[![CI](https://github.com/lfcyk/AI-Care-Note-Summarizer/actions/workflows/ci.yml/badge.svg)](https://github.com/lfcyk/AI-Care-Note-Summarizer/actions/workflows/ci.yml)

</div>

![Caregiver dashboard](docs/screenshots/caregiver.jpg)

## Features
- **Caregiver dashboard**: write notes, share them with a family member, see summary status at a glance, search, regenerate or delete.
- **AI summaries in English and 日本語**: generated in the background by a Celery worker using OpenAI structured outputs.
- **Family portal**: a day-by-day timeline of updates, with an EN / JP / both toggle. Families never see the raw notes.
- **Multi-tenant**: every care facility's data is isolated, and roles (caregiver, family, admin) are enforced by the API.
- **Secure sessions**: JWTs live in httpOnly cookies behind a Next.js proxy, and refresh automatically.
- **Light and dark mode**, responsive on phones.

| Family portal (dark mode) | On a phone |
|---|---|
| ![Family portal](docs/screenshots/family-dark.jpg) | <img src="docs/screenshots/family-mobile.jpg" alt="Family portal on a phone" width="280"> |

## Demo
Live demo: _coming soon_

Run `python manage.py seed_demo` to create these accounts (password `carenote-demo`):

| Username | Role | Facility |
|---|---|---|
| `demo_caregiver` | Caregiver | Sakura Care Home |
| `demo_family` | Family of Tanaka Haruko | Sakura Care Home |
| `demo_family2` | Family of Suzuki Ichiro | Sakura Care Home |
| `momiji_caregiver` | Caregiver | Momiji Care Home (shows tenant isolation) |

## Tech Stack
- **Frontend**: Next.js 15 (App Router), React 19, Tailwind CSS 4, TanStack Query, Lucide icons
- **Backend**: Django 5 + Django REST Framework, Djoser + SimpleJWT, Celery
- **Data**: PostgreSQL (Amazon RDS), Redis
- **AI**: OpenAI Responses API (`gpt-4o-mini` by default)
- **Infrastructure**: Docker Compose on AWS EC2 with Caddy (automatic HTTPS), Vercel for the frontend, GitHub Actions CI

## Architecture

```mermaid
flowchart LR
    subgraph Client
        B[Browser]
    end
    subgraph Vercel
        N["Next.js app<br/>pages + /api/auth + /api/proxy"]
    end
    subgraph EC2["AWS EC2 (Docker Compose)"]
        C["Caddy<br/>HTTPS"] --> W["Django REST API<br/>gunicorn"]
        W -- "queue summary task" --> R[(Redis)]
        R --> K["Celery worker"]
    end
    DB[("Amazon RDS<br/>PostgreSQL")]
    AI["OpenAI API"]

    B -- "pages, httpOnly JWT cookies" --> N
    N -- "server-side, Bearer JWT" --> C
    W <--> DB
    K <--> DB
    K -- "note text" --> AI
```

1. A caregiver saves a note. The API stores it with `summary_status = pending` and queues a Celery task.
2. The worker asks OpenAI for an English and a Japanese summary (structured output), then marks the note `done` or `failed`.
3. The caregiver dashboard polls while a summary is pending. The family portal shows only summarized notes addressed to that family member.

## Getting Started

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # then set OPENAI_API_KEY (and DATABASE_URL for Postgres)
python manage.py migrate
python manage.py seed_demo         # demo facilities, accounts and notes (no OpenAI calls)
python manage.py runserver
```

Without `DATABASE_URL` the backend uses SQLite, and without `CELERY_BROKER_URL` summaries are generated inline. To run summaries in the background, start Redis, set `CELERY_BROKER_URL=redis://localhost:6379/0`, and run a worker:
```bash
celery -A project worker -l info
```

Run the tests with `python manage.py test core` (needs `DJANGO_DEBUG=True` or a `DJANGO_SECRET_KEY`).

### Frontend
```bash
cd frontend
npm install
cp .env.example .env.local    # DJANGO_API_URL, default http://127.0.0.1:8000
npm run dev
```

The browser never talks to Django directly. Next.js route handlers log in (`/api/auth/login`), keep the JWTs in httpOnly cookies, refresh them automatically, and forward API calls through `/api/proxy/...`, so no CORS setup is needed for the frontend. Middleware sends caregivers to `/caregiver` and family members to `/family`.

## API
| Endpoint | Who | Purpose |
|---|---|---|
| `POST /auth/users/` | anyone | Sign up as `caregiver` or `family` in a tenant |
| `POST /auth/jwt/create/` | anyone | Log in, returns access + refresh tokens |
| `GET /auth/users/me/` | logged in | Current user, including `role` and `tenant` |
| `/api/carenotes/` | caregiver, admin | CRUD notes in your tenant; summaries are generated automatically (`summary_status`: pending, done, failed) |
| `POST /api/carenotes/{id}/regenerate_summary/` | note author, admin | Re-run the AI summary |
| `GET /api/family-members/` | caregiver, admin | Family accounts in your tenant |
| `GET /api/family/carenotes/` | family | Summaries of notes addressed to you |

## Deployment
The API runs on AWS EC2 (Docker Compose: gunicorn, Celery, Redis, Caddy for HTTPS) with Amazon RDS for PostgreSQL, and the frontend runs on Vercel. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for step-by-step setup.
