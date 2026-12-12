# AI Care Note Summarizer

## Overview
A SaaS web application for caregivers and families. Caregivers log daily notes about elderly patients, and AI generates concise summaries for families.

## Features
- Caregiver note logging
- AI-powered summaries (English + Japanese)
- Family dashboard
- Multi-tenant support
- Deployed on AWS + Vercel

## Tech Stack
- Frontend: Next.js, Tailwind, React Query
- Backend: Django REST Framework
- Database: PostgreSQL (RDS)
- AI: OpenAI GPT API
- Cloud: AWS EC2, RDS, S3

## Architecture
(diagram.png)

## Getting Started

### Backend
```bash
cd backend
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env          # then set OPENAI_API_KEY (and DATABASE_URL for Postgres)
python manage.py migrate
python manage.py createsuperuser   # create a Tenant in /admin, then sign up users via /auth/users/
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

## Demo
(link to deployed app)

