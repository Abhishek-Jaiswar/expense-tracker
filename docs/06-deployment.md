# Deployment

## Run the production stack locally

```powershell
# A separate env file with REAL secrets (never commit it):
python -c "import secrets; print(secrets.token_urlsafe(48))"   # -> JWT_SECRET_KEY
python -c "import secrets; print(secrets.token_urlsafe(24))"   # -> POSTGRES_PASSWORD

docker compose -f docker-compose.prod.yml --env-file prod.env up --build -d
docker compose -f docker-compose.prod.yml --env-file prod.env logs -f backend
```

Minimum `prod.env`:

```dotenv
POSTGRES_USER=expense
POSTGRES_PASSWORD=<generated>
POSTGRES_DB=expense_tracker
JWT_SECRET_KEY=<generated, 32+ chars>
COOKIE_SECURE=true
HTTP_PORT=8080          # optional; defaults to 80
```

Open `http://localhost:8080`. (Browsers treat `localhost` as a secure
context, so `Secure` cookies work there without HTTPS. A real domain
**needs HTTPS**.)

### What happens on `up`

1. `db` starts and becomes healthy (`pg_isready`).
2. `migrate` runs `alembic upgrade head` once and exits with code 0.
3. `backend` starts only after `migrate` succeeds (`service_completed_successfully`).
4. `frontend` and `nginx` start. nginx is the only container with a published port.

If the API refuses to start, check its logs. The settings validator stops it
from booting with a dev JWT secret or `COOKIE_SECURE=false`. That is deliberate.

## Production checklist

- [ ] **HTTPS.** Terminate TLS at a load balancer (AWS ALB, Cloudflare,
      Fly.io), or add certbot / Caddy in front of nginx.
- [ ] **Secrets.** Inject from a secret manager (AWS Secrets Manager, Doppler,
      GitHub environment secrets), never from a committed file.
- [ ] **Managed Postgres** (RDS, Cloud SQL, Neon) with automated backups and
      point-in-time recovery, instead of a container volume. Point
      `POSTGRES_HOST` at it and delete the `db` service.
- [ ] **Backups tested.** A backup you've never restored is not a backup.
- [ ] **Log shipping.** Logs are JSON on stdout; your platform collects them.
- [ ] **Monitoring/alerts** on `/ready`, error rate and latency.
- [ ] **Image registry + tags.** Push images tagged with the git SHA from CI;
      deploy by tag, and roll back by redeploying the previous tag.
- [ ] **Scaling.** `WEB_CONCURRENCY` sets uvicorn workers per container.
      Scale containers horizontally behind the proxy. Migrations stay a
      one-off job.

## Where this would run

Any container platform works, because the app is 12-factor: Fly.io, Render,
Railway, AWS ECS/Fargate, Google Cloud Run, a VPS with Docker Compose, or
Kubernetes. Kubernetes uses `/health` for its liveness probe and `/ready`
for its readiness probe, and runs `migrate` as a Job or init container.
