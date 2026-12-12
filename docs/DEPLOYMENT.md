# Deployment guide

Architecture:

```
Browser ──► Vercel (Next.js) ──server-side──► EC2: Caddy (HTTPS) ─► gunicorn (Django API)
                                                       │                 │
                                                       │            Redis ◄─► Celery worker ─► OpenAI
                                                       └────────────► Amazon RDS (PostgreSQL)
```

The browser only talks to Vercel. Next.js route handlers call the Django API from the server, so the API needs no CORS setup for the app.

Cost: AWS accounts created after July 15, 2025 get the Free plan, with up to $200 in credits for 6 months, which comfortably covers a `t3.micro` EC2 instance, a `db.t4g.micro` RDS database, and an Elastic IP for a demo. After the credits, expect roughly $25 to $30 per month for those three. Older accounts may still have the 12-month free tier. OpenAI usage is billed separately. Vercel Hobby is free. Check https://aws.amazon.com/free/ for the current terms.

## 1. Amazon RDS (PostgreSQL)

1. RDS console → **Create database** → PostgreSQL 16, template **Free tier**.
2. DB instance identifier `carenotes`, master username `carenotes`, set a strong password.
3. Instance `db.t4g.micro`, 20 GB gp3 storage.
4. Connectivity: **Don't connect to an EC2 resource** for now, **Public access: No**, create a new security group named `carenotes-db`.
5. Additional configuration → Initial database name `carenotes`.
6. After it is created, copy the **endpoint** (for example `carenotes.xxxx.ap-northeast-1.rds.amazonaws.com`).

## 2. EC2 host

1. EC2 console → **Launch instance** → Ubuntu Server 24.04 LTS, `t3.micro` (or `t3.small` for more headroom), a key pair you have.
2. Security group `carenotes-web`: allow **SSH 22** from your IP only, **HTTP 80** and **HTTPS 443** from anywhere.
3. Storage: 20 GB gp3.
4. Allocate an **Elastic IP** and associate it with the instance.
5. Back in RDS → the `carenotes-db` security group → add an inbound rule: **PostgreSQL 5432** from the security group `carenotes-web`.

## 3. DNS

Create an `A` record for your API host (for example `api.yourdomain.com`) pointing at the Elastic IP. Caddy needs this to get the HTTPS certificate.

No domain? Use a free one from a provider such as DuckDNS, or `<elastic-ip>.sslip.io`, which resolves to the IP with no setup.

## 4. Install and start the API

SSH into the instance:

```bash
sudo apt-get update && sudo apt-get install -y ca-certificates curl git
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker

git clone https://github.com/lfcyk/AI-Care-Note-Summarizer.git
cd AI-Care-Note-Summarizer/deploy
cp .env.example .env
nano .env          # fill in every value, see below
docker compose up -d --build
docker compose ps  # web should become "healthy"
curl https://api.yourdomain.com/healthz/   # {"status": "ok"}
```

Values in `deploy/.env`:

| Variable | Value |
|---|---|
| `API_DOMAIN` | `api.yourdomain.com` |
| `DJANGO_SECRET_KEY` | output of `python3 -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DJANGO_ALLOWED_HOSTS` | `api.yourdomain.com` |
| `CSRF_TRUSTED_ORIGINS` | `https://api.yourdomain.com` |
| `CORS_ALLOWED_ORIGINS` | your Vercel URL |
| `DATABASE_URL` | `postgres://carenotes:<password>@<rds-endpoint>:5432/carenotes?sslmode=require` |
| `CELERY_BROKER_URL` | `redis://redis:6379/0` (keep as is) |
| `OPENAI_API_KEY` | your key |

Migrations run automatically when the `web` container starts.

Create an admin account and the first facility:

```bash
docker compose exec web python manage.py createsuperuser
```

To load the demo facilities, accounts and notes (no OpenAI calls), run:

```bash
docker compose exec web python manage.py seed_demo --password 'choose-a-demo-password'
```

Then open `https://api.yourdomain.com/admin/`, add a **Tenant**, and add a **User profile** for your superuser if you also want to use it in the app. Caregiver and family accounts can sign up through `POST /auth/users/` with that tenant's id.

### Updating

```bash
cd AI-Care-Note-Summarizer && git pull
cd deploy && docker compose up -d --build
```

### Logs

```bash
docker compose logs -f web worker
```

## 5. Vercel (frontend)

1. vercel.com → **Add New… → Project** → import `lfcyk/AI-Care-Note-Summarizer`.
2. **Root Directory**: `frontend`. Framework preset: Next.js (detected).
3. Environment variable: `DJANGO_API_URL` = `https://api.yourdomain.com` (no trailing slash, no `/api`).
4. Deploy. Put the resulting `https://….vercel.app` URL into `CORS_ALLOWED_ORIGINS` in `deploy/.env` and run `docker compose up -d` again.

Every push to `main` redeploys the frontend automatically. Pull requests get preview URLs.

## Trying the stack locally

The same compose file runs on any machine with Docker, using a bundled Postgres instead of RDS:

```bash
cd deploy
cp .env.example .env
# set API_DOMAIN=localhost, DJANGO_ALLOWED_HOSTS=localhost,
# DATABASE_URL=postgres://carenotes:carenotes@db:5432/carenotes, and a secret key
docker compose --profile local-db up -d --build
curl -k https://localhost/healthz/
```

Caddy uses a self-signed certificate for `localhost`.

## CI

`.github/workflows/ci.yml` runs on every pull request and push to `main`:
backend tests against PostgreSQL 16, Django deploy checks, a missing-migration check, frontend lint, type check, and build, and a Docker image build.
