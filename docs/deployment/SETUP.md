# Deploying melora

Pushes to `main` run CI. If it passes, `.github/workflows/deploy.yml`:
1. builds the image, tagged `latest` and with the commit SHA, and pushes it to the homelab's
   private registry;
2. joins the tailnet (`tag:ci`) and pipes a tar of `.env` (built from GitHub secrets) and
   `docker-compose.prod.yml` into the homelab's generic deploy hook:
   `sudo -n /usr/local/sbin/app-deploy melora`, as the restricted account `github-deploy`.

## The server side lives in the homelab repo

The hook, its security policy and melora's server-side settings belong to the homelab
(server-configs repo), not to this repo. See its `docs/app-deploy.md`. As root, the hook:
- accepts only `.env`, `docker-compose.prod.yml` and the run's GitHub identity token from CI, and
  verifies that token: only this repo's `main` branch may deploy melora (`deploy.repo`);
- checks the compose file against a policy: no privileged mode, host access, bind mounts or host
  ports; only the allowed networks, hostname (`MELORA_DOMAIN`) and images;
- sets melora's database role password to the `POSTGRES_PASSWORD` secret before restarting
  anything, so **rotating the DB password = change the GitHub secret + deploy**;
- pulls, restarts, waits for the container healthcheck, checks the SPA, and removes the `.env`.

Melora's settings are the `deploy.*` keys of `[melora]` in the homelab's
`external-services.conf`, applied with `make app-sync`:
```ini
deploy.host = melora                        # melora.<domain>: the only hostname it may claim
deploy.files = docker-compose.prod.yml
deploy.project = melora-music-stream        # keeps the existing containers, network, volume
deploy.health = melora-fullstack http://localhost/
deploy.required_env = REGISTRY_NAMESPACE MELORA_DOMAIN JWT_SECRET_KEY SESSION_SECRET_KEY POSTGRES_PASSWORD REDIS_URL
```
The stack lives in `/opt/apps/melora` (root, 0750).

## What melora needs from the homelab
- Tailscale SSH on the server (`tailscale up --ssh --advertise-tags=tag:server`) and a tailnet
  policy letting `tag:ci` SSH in as `github-deploy`.
- `make app-deploy-install` (once) and `make app-sync`.
- The shared Postgres with melora's database and role (`[melora]` in `external-services.conf`;
  in the running Postgres: `make secrets-external`, then `make db-migrate`).
- A Tailscale trust credential (tag `tag:ci`) whose subject matches this repo's GitHub identity
  token. This repo uses GitHub's immutable subject (`use_immutable_subject: true`), so it's
  `repo:sachin-acharya-projects@<owner_id>/melora-music-stream@<repo_id>:ref:refs/heads/main`.
  Get the IDs with `gh api repos/sachin-acharya-projects/melora-music-stream/actions/oidc/customization/sub`
  (or use a wildcard credential for all your repos). Details: the homelab's `docs/app-deploy.md`,
  "Tailscale trust credential for CI".
- A Valkey user, `make redis-user NAME=melora`. Its URL is the `REDIS_URL` secret.
- A registry login for CI (`REGISTRY_USERNAME` / `REGISTRY_PASSWORD`).

## GitHub secrets
See [github-secrets.md](github-secrets.md); `scripts/set_secret.sh` sets them.

## Admin account
`ROOT_ADMIN_EMAIL` is an admin from its first Google sign-in, and is (re)promoted at every app
start. No deploy step is needed.

## Rolling back
Re-run an earlier successful *Deploy Melora* run, or deploy a previous image by its SHA tag
(`REGISTRY_IMAGE=melora-fullstack:<sha>`).
