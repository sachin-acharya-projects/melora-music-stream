# Melora deploy: step-by-step setup (manual, end to end)

The complete manual procedure, from Tailscale and GitHub configuration to the restricted
deploy user, the root deploy hook, and the workflow that calls it. **Everything here is done by
hand with standard tools** (`useradd`, `visudo`, `install`, `docker`, `tailscale`, `gh`/the
GitHub and Tailscale web consoles). No helper script from this project is needed. The only
project file you install is the deploy hook itself, `scripts/melora-deploy` from the melora repo.
(`scripts/server/setup-melora-deploy.sh` is an optional automation of steps 5–7.)

Placeholders: `<OWNER>/<REPO>` (today `sachin-acharya-projects/melora-music-stream`),
`<SERVER_HOST>` (tailnet name, e.g. `homeserver`), `<MELORA_DOMAIN>`, `<REGISTRY_HOST>`,
`<PROJECT_DIR>` (recommended `/opt/melora`).

**Steps**
1. [How the pieces fit](#1-how-the-pieces-fit)
2. [Tailscale: tags, access rules, CI credential](#2-tailscale-tags-access-rules-ci-credential)
3. [GitHub: repository settings and secrets](#3-github-repository-settings-and-secrets)
4. [Server: Tailscale node](#4-server-tailscale-node)
5. [Server: create the `github-deploy` user](#5-server-create-the-github-deploy-user)
6. [Server: project dir, deploy script, config](#6-server-project-dir-deploy-script-config)
7. [Server: the sudo rule](#7-server-the-sudo-rule)
8. [Homelab: database and network prerequisites](#8-homelab-database-and-network-prerequisites)
9. [Workflow integration](#9-workflow-integration)
10. [First deploy and verification](#10-first-deploy-and-verification)
11. [Operating it](#11-operating-it)

---

## 1. How the pieces fit

```
GitHub (push to main)
  └─ GitHub-hosted runner (ubuntu-latest)
       ├─ joins tailnet as tag:ci  ← Tailscale credential (OIDC, no stored secret key)
       ├─ docker push ──────────────► <REGISTRY_HOST> (homelab registry via Caddy, tailnet only)
       ├─ tailscale ssh github-deploy@<SERVER_HOST>  "cat > /tmp/melora-docker-compose.prod.yml"
       └─ tailscale ssh github-deploy@<SERVER_HOST>  "sudo -n /usr/local/sbin/melora-deploy" < .env
                                                         │
server: github-deploy ──(only this one sudo rule)──► melora-deploy (root)
           verify upload → write .env 0600 → policy-check compose → pull → up → health → delete .env
```

Privileges of `github-deploy`, at a glance:

| Gets | Does not get |
|---|---|
| Login **only** via Tailscale SSH, **only** from `tag:ci` | A password, SSH keys, OpenSSH login |
| Write to `/tmp` (to stage the compose file) | `docker` group (= root), `sudo`/`adm` groups |
| `sudo -n /usr/local/sbin/melora-deploy` with **no arguments** | Any other sudo command; a say in where root writes (project dir is pinned) |

---

## 2. Tailscale: tags, access rules, CI credential

Admin console → **Access controls** (policy file). Add or confirm:

**2.1 Tag owners**
```jsonc
"tagOwners": {
  "tag:ci":     ["autogroup:admin"],
  "tag:server": ["autogroup:admin"]
}
```

**2.2 Network access: CI may reach the server only for SSH and the registry**
```jsonc
"grants": [
  {"src": ["tag:ci"], "dst": ["tag:server"], "ip": ["tcp:22", "tcp:443", "icmp:*"]}
]
```
(If your policy uses `acls` instead of `grants`:
`{"action": "accept", "src": ["tag:ci"], "dst": ["tag:server:22,443"]}`.)

**2.3 SSH: CI may log in only as `github-deploy`**
```jsonc
"ssh": [
  {"action": "accept", "src": ["tag:ci"], "dst": ["tag:server"], "users": ["github-deploy"]}
]
```
Keep your admin rule (`autogroup:admin` → admin-owned devices as `autogroup:nonroot`) as is.
It does not reach the tagged server. **Never** add `tag:server` to a rule that allows
`autogroup:nonroot` or `root`.

**2.4 CI credential (OIDC / workload identity federation, no long-lived secret)**
Admin console → **Settings → Trust credentials** (or *OAuth clients*) → new credential for
**GitHub Actions / OpenID Connect**. Labels may differ slightly between console versions.
- Issuer: `https://token.actions.githubusercontent.com`
- Subject: restrict to the repo **and** branch: `repo:<OWNER>/<REPO>:ref:refs/heads/main`
- Scope: create auth keys / devices, **tag `tag:ci` only**
- Note the **client ID** (→ GitHub secret `TS_CLIENT_ID`) and the **audience**
  (→ `TS_AUDIENCE`)

Pinning the subject to `main` means a workflow on any other branch, or from a fork, can't
join the tailnet even if it gets hold of the client ID.

---

## 3. GitHub: repository settings and secrets

**3.1 Settings** (`<OWNER>/<REPO>` → Settings)
- *Branches / Rules*: protect `main` (require PR). A push to `main` deploys to production.
- *Actions → General → Workflow permissions*: read-only `GITHUB_TOKEN`.
- *Actions → General → Fork PR approval*: require approval for all external contributors.
- Optional: *Environments → New environment* `production`, deployment branch `main` only,
  optionally *Required reviewers*. Then put the secrets below in that environment rather than
  in repo secrets, so only jobs that declare `environment: production` can read them.

**3.2 Secrets** (*Settings → Secrets and variables → Actions*, or the `production` environment).
CLI: `gh secret set NAME -R <OWNER>/<REPO> [--env production]` (reads the value from stdin).

| Secret | Value | Used for |
|---|---|---|
| `TS_CLIENT_ID` | from 2.4 | join tailnet |
| `TS_AUDIENCE` | from 2.4 | join tailnet |
| `SERVER_HOST` | `<SERVER_HOST>` (tailnet name, not an IP) | ping + ssh target |
| `SERVER_USERNAME` | `github-deploy` | ssh user |
| `DEPLOY_SCRIPT_PATH` | `/usr/local/sbin/melora-deploy` | the sudo'd hook |
| `MELORA_PROJECT_DIR` | `<PROJECT_DIR>`, or don't set it (the server pins it) | must match the pin |
| `REGISTRY_HOST` | `<REGISTRY_HOST>` | image push/pull |
| `REGISTRY_IMAGE` | `melora-fullstack:latest` | image name |
| `MELORA_DOMAIN` | `<MELORA_DOMAIN>` | Caddy label |
| `POSTGRES_PASSWORD` | the melora DB role's password (step 8) | app |
| `JWT_SECRET_KEY` | `openssl rand -hex 32` | app |
| `ROOT_ADMIN_EMAIL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`, `FRONTEND_URL`, `BACKEND_CORS_ORIGINS` | app config | app |

Set `BACKEND_CORS_ORIGINS` to `["https://<MELORA_DOMAIN>"]`, not the `["*"]` default.

---

## 4. Server: Tailscale node

```bash
sudo tailscale up --ssh --hostname=<SERVER_HOST> --advertise-tags=tag:server
tailscale debug prefs | grep RunSSH        # "RunSSH": true
tailscale status --self                    # shows tag:server
```
`--ssh` makes tailscaled answer Tailscale SSH itself. It doesn't go through OpenSSH or ufw,
and it is authorised purely by the policy in step 2.3.

---

## 5. Server: create the `github-deploy` user

A regular account (Tailscale SSH needs a real shell to run the workflow's commands), but with
no credentials and no privileged groups:
```bash
sudo useradd --create-home --user-group --shell /bin/bash github-deploy
sudo passwd -l github-deploy                       # no password login, ever
sudo chmod 0750 /home/github-deploy
for g in docker sudo adm lxd libvirt; do sudo gpasswd -d github-deploy "$g" 2>/dev/null; done
id github-deploy                                   # github-deploy (+ users) only
```
No SSH keys: Tailscale SSH doesn't use `authorized_keys`. Remove any leftovers:
```bash
sudo ls -la /home/github-deploy/.ssh 2>/dev/null
sudo mv /home/github-deploy/.ssh/authorized_keys /root/github-deploy.authorized_keys.bak 2>/dev/null
```
Deny OpenSSH for it (Tailscale SSH is unaffected):
```bash
printf '# deploy account: Tailscale SSH only\nDenyUsers github-deploy\n' \
  | sudo tee /etc/ssh/sshd_config.d/10-deny-github-deploy.conf
sudo sshd -t && sudo systemctl reload ssh
sudo sshd -T | grep -i denyusers                   # contains github-deploy
```

---

## 6. Server: project dir, deploy script, config

**6.1 Project dir**: root-owned, so only root (the hook) decides what runs:
```bash
sudo install -d -o root -g root -m 0750 <PROJECT_DIR>
```

**6.2 Deploy script** (source: melora repo `scripts/melora-deploy`)

a) Syntax check:
```bash
NEW=scripts/melora-deploy
bash -n "$NEW" && echo "syntax OK"
```
b) **Pre-flight** (only if a compose file is already deployed): check that it passes the new
script's compose policy, so the next CI deploy isn't rejected by surprise. This runs the
policy block embedded in the script against the deployed compose file:
```bash
POLICY="$(sed -n "/^POLICY_PY=\"\$(cat <<'PY'\$/,/^PY\$/p" "$NEW" | sed '1d;$d')"
ENVF=$(mktemp)
printf 'REGISTRY_NAMESPACE=x/y:z\nMELORA_DOMAIN=example.invalid\nJWT_SECRET_KEY=x\nPOSTGRES_PASSWORD=x\n' > "$ENVF"
sudo docker compose -f <PROJECT_DIR>/docker-compose.prod.yml --env-file "$ENVF" config --format json \
  | ALLOWED_NETWORKS="db_net proxy_net" python3 -I -c "$POLICY" && echo "PRE-FLIGHT PASS"
rm -f "$ENVF"
```
Expected: `PRE-FLIGHT PASS`. Otherwise it lists each violation (e.g.
`redis: bind mount not allowed: /`). Fix the compose file first.

c) Back up the current script (for rollback), then install:
```bash
sudo install -d -m 0700 /root/melora-deploy-backup
[ -f /usr/local/sbin/melora-deploy ] && \
  sudo cp -a /usr/local/sbin/melora-deploy /root/melora-deploy-backup/melora-deploy.$(date +%Y%m%d-%H%M%S)
sudo install -o root -g root -m 0750 "$NEW" /usr/local/sbin/melora-deploy
```
`0750 root:root` means `github-deploy` can't read or change it. It can only run it via sudo.

**6.3 Config**: pins the project dir and the expected uploader:
```bash
[ -f /etc/melora-deploy.conf ] && \
  sudo cp -a /etc/melora-deploy.conf /root/melora-deploy-backup/melora-deploy.conf.$(date +%Y%m%d-%H%M%S)
sudo tee /etc/melora-deploy.conf >/dev/null <<'EOF'
# Read (parsed, not sourced) by /usr/local/sbin/melora-deploy
MELORA_PROJECT_DIR=<PROJECT_DIR>
DEPLOY_USER=github-deploy
ALLOWED_NETWORKS="db_net proxy_net"
# Postgres role whose password is set to the POSTGRES_PASSWORD secret on every deploy,
# and the shared Postgres container (both default to these values):
DB_ROLE=melora
PG_CONTAINER=postgres
EOF
sudo chown root:root /etc/melora-deploy.conf && sudo chmod 0644 /etc/melora-deploy.conf
```
The script refuses to run if this file is not root-owned or is group/world-writable.

---

## 7. Server: the sudo rule

Back up the existing rule (if any), then always edit sudoers through `visudo` (a syntax error
in sudoers can lock out sudo entirely):
```bash
[ -f /etc/sudoers.d/melora-deploy ] && \
  sudo cp -a /etc/sudoers.d/melora-deploy /root/melora-deploy-backup/sudoers.$(date +%Y%m%d-%H%M%S)
sudo visudo -f /etc/sudoers.d/melora-deploy
```
Content (one line):
```
github-deploy ALL=(root) NOPASSWD: /usr/local/sbin/melora-deploy ""
```
| Part | Meaning |
|---|---|
| `github-deploy` | only this user |
| `ALL=` | on this host |
| `(root)` | may act as root only (not other users) |
| `NOPASSWD:` | no password, so CI's `sudo -n` works non-interactively |
| `/usr/local/sbin/melora-deploy` | exact absolute path, root-owned, not writable by the user |
| `""` | **no arguments** allowed |

```bash
sudo chmod 0440 /etc/sudoers.d/melora-deploy
sudo visudo -c                                  # all files parsed OK
sudo -l -U github-deploy                        # (root) NOPASSWD: /usr/local/sbin/melora-deploy ""
```
Debian's default `Defaults env_reset, secure_path=…` applies, so the caller can't inject
`PATH` or other environment variables.

---

## 8. Homelab: database and network prerequisites

Melora attaches to two homelab Docker networks and the shared Postgres:
```bash
docker network ls --format '{{.Name}}' | grep -xE 'db_net|proxy_net'   # both exist
docker ps --format '{{.Names}}' | grep -xE 'postgres|caddy|registry'   # all running
```
Database and role: created by the homelab repo from `external-services.conf` + `secrets/`
(`make secrets-external`, `make db-migrate`, then `make cleanup-external`), or brought back by
`make restore`. You don't need to keep the role's password in step with the `POSTGRES_PASSWORD`
GitHub secret: the hook sets the role to it on every deploy (step 4b in the hook). Check the
database exists:
```bash
docker exec postgres sh -c 'psql -U "$POSTGRES_USER" -Atc "select datname from pg_database where datname='"'"'melora'"'"'"'
```

---

## 9. Workflow integration

### 9.1 What the current `deploy.yml` needs
`runs-on: ubuntu-latest`, `permissions: { id-token: write, contents: read }` (for OIDC), and
these steps: `actions/checkout`, `tailscale/github-action` (with `oauth-client-id`,
`audience`, `tags: tag:ci`, `ping`), build+push, upload via `tailscale ssh … "cat > /tmp/…"`,
deploy via `tailscale ssh … "sudo -n \"$DEPLOY_SCRIPT_PATH\""` with the `.env` on stdin.
It works unchanged with the hardened hook.

### 9.2 Recommended hardened version
Same behaviour, plus: actions pinned by SHA, no overlapping deploys, secrets passed via
`env:` (never interpolated into the script text), main-only, optional environment gate.
```yaml
name: Deploy Melora

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  id-token: write      # OIDC for Tailscale
  contents: read

concurrency:
  group: deploy-production
  cancel-in-progress: false

jobs:
  deploy:
    name: Deploy to the Server
    if: github.repository == '<OWNER>/<REPO>' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    environment: production          # optional gate + environment-scoped secrets
    timeout-minutes: 20
    env:
      REGISTRY_HOST: ${{ secrets.REGISTRY_HOST }}
      REGISTRY_IMAGE: ${{ secrets.REGISTRY_IMAGE || 'melora-fullstack:latest' }}
      MELORA_DOMAIN: ${{ secrets.MELORA_DOMAIN }}
      TARGET: ${{ secrets.SERVER_USERNAME }}@${{ secrets.SERVER_HOST }}
      DEPLOY_SCRIPT_PATH: ${{ secrets.DEPLOY_SCRIPT_PATH }}
    steps:
      - uses: actions/checkout@<checkout-commit-sha>          # gh api repos/actions/checkout/commits/v4 --jq .sha
        with: { persist-credentials: false }

      - uses: tailscale/github-action@<tailscale-commit-sha>  # gh api repos/tailscale/github-action/commits/v4 --jq .sha
        with:
          oauth-client-id: ${{ secrets.TS_CLIENT_ID }}
          audience: ${{ secrets.TS_AUDIENCE }}
          tags: tag:ci
          ping: ${{ secrets.SERVER_HOST }}

      - name: Build and push image
        run: |
          IMAGE="${REGISTRY_HOST}/${REGISTRY_IMAGE}"
          docker build -t "$IMAGE" .
          docker push "$IMAGE"

      - name: Upload docker-compose.prod.yml
        run: tailscale ssh "$TARGET" "cat > /tmp/melora-docker-compose.prod.yml" < docker-compose.prod.yml

      - name: Deploy
        env:
          POSTGRES_PASSWORD: ${{ secrets.POSTGRES_PASSWORD }}
          REDIS_URL: ${{ secrets.REDIS_URL }}
          JWT_SECRET_KEY: ${{ secrets.JWT_SECRET_KEY }}
          ROOT_ADMIN_EMAIL: ${{ secrets.ROOT_ADMIN_EMAIL }}
          GOOGLE_CLIENT_ID: ${{ secrets.GOOGLE_CLIENT_ID }}
          GOOGLE_CLIENT_SECRET: ${{ secrets.GOOGLE_CLIENT_SECRET }}
          GOOGLE_REDIRECT_URI: ${{ secrets.GOOGLE_REDIRECT_URI }}
          FRONTEND_URL: ${{ secrets.FRONTEND_URL }}
          BACKEND_CORS_ORIGINS: ${{ secrets.BACKEND_CORS_ORIGINS }}
          POSTGRES_USER: ${{ secrets.POSTGRES_USER || 'melora' }}
          POSTGRES_DB: ${{ secrets.POSTGRES_DB || 'melora' }}
        run: |
          {
            printf 'PORT=8000\nDEBUG=false\n'
            printf 'REDIS_URL=%s\n'            "$REDIS_URL"
            printf 'REGISTRY_NAMESPACE=%s\n' "${REGISTRY_HOST}/${REGISTRY_IMAGE}"
            printf 'MELORA_DOMAIN=%s\n'        "$MELORA_DOMAIN"
            printf 'POSTGRES_USER=%s\n'        "$POSTGRES_USER"
            printf 'POSTGRES_PASSWORD=%s\n'    "$POSTGRES_PASSWORD"
            printf 'POSTGRES_DB=%s\n'          "$POSTGRES_DB"
            printf 'JWT_SECRET_KEY=%s\n'       "$JWT_SECRET_KEY"
            printf 'ROOT_ADMIN_EMAIL=%s\n'     "$ROOT_ADMIN_EMAIL"
            printf 'FRONTEND_URL=%s\n'         "$FRONTEND_URL"
            printf 'BACKEND_CORS_ORIGINS=%s\n' "$BACKEND_CORS_ORIGINS"
            printf 'GOOGLE_CLIENT_ID=%s\n'     "$GOOGLE_CLIENT_ID"
            printf 'GOOGLE_CLIENT_SECRET=%s\n' "$GOOGLE_CLIENT_SECRET"
            printf 'GOOGLE_REDIRECT_URI=%s\n'  "$GOOGLE_REDIRECT_URI"
          } | tailscale ssh "$TARGET" "sudo -n \"$DEPLOY_SCRIPT_PATH\""
```
Notes:
- `MELORA_PROJECT_DIR` is omitted on purpose: the server's pinned value is used. If you
  keep sending it, it must equal the pin.
- Keep the defaults your current workflow uses (`PORT`, `DEBUG`, …) if they differ.
- Change the workflow and the server together only when needed. The hardened hook accepts
  both the current and this version.

### 9.3 Changing what the hook allows
The compose policy lives in `melora-deploy` (`POLICY_PY`). It rejects privileged mode, host
namespaces, devices, `cap_add`, bind mounts, `docker.sock`, published ports and external
networks other than `db_net`/`proxy_net`. To allow something new, change the policy in the
melora repo deliberately, review it, and reinstall the script (step 6.2).

---

## 10. First deploy and verification

1. GitHub → *Actions → Deploy Melora → Run workflow* (branch `main`).
2. The log should show: Tailscale connected → image pushed → compose uploaded →
   `Validating docker-compose.prod.yml against the deploy policy...` → health checks →
   `Deployment completed!` → `Post-deploy cleanup: removed …/.env`.
3. On the server:
   ```bash
   docker ps --format '{{.Names}}\t{{.Status}}' | grep melora    # both up
   sudo ls -la <PROJECT_DIR>                                     # no .env left behind
   ls -la /tmp/melora-docker-compose.prod.yml 2>&1               # gone (consumed)
   sudo journalctl _COMM=sudo --since -1h | grep melora-deploy   # who ran it, when
   ```
4. Negative checks (should all fail):
   ```bash
   sudo -u github-deploy sudo -n /usr/local/sbin/melora-deploy --help </dev/null   # args refused
   sudo -u github-deploy sudo -n id                                     # not allowed
   sudo -u github-deploy docker ps                                      # permission denied
   ```

### Troubleshooting by CI error message
| CI log message | Meaning / fix |
|---|---|
| `sudo: a password is required` | The sudo rule is missing, or doesn't match `DEPLOY_SCRIPT_PATH` exactly: redo step 7 |
| `sudo: ... is not allowed to execute ... as root` | The workflow passed arguments; the rule allows none |
| `empty .env received on stdin` | The deploy step didn't pipe the `.env` (check the `{ ... } \| tailscale ssh ...` block) |
| `MELORA_PROJECT_DIR from CI (...) differs from the pinned ...` | Set the GitHub secret to the value in `/etc/melora-deploy.conf`, or delete the secret |
| `/etc/melora-deploy.conf must be owned by root` / `...writable` | Redo the `chown`/`chmod` in 6.3 |
| `refusing unsafe project dir` | The pinned dir is a system path; pick e.g. `/opt/melora` (6.1, 6.3) |
| `... is owned by 'X', expected 'github-deploy' — refusing` / `... is a symlink` | Something other than CI created `/tmp/melora-docker-compose.prod.yml`. Inspect it, delete it, re-run |
| `compose file violates the deploy policy` + list | The compose uses something blocked (privileged, host network, bind mount, published port, unknown network…). Change the compose file, or change the policy deliberately (9.3) |
| `API/SPA did not become healthy inside melora-fullstack` | App failed to start: `docker logs melora-fullstack` (DB password mismatch is common: step 8) |
| Tailscale step fails / `ping` times out | Server not tagged or `--ssh` off (step 4), or the policy lacks `tag:ci` → `tag:server` (step 2) |
| `tailscale ssh: ... not allowed` | SSH rule missing `github-deploy` in `users` (2.3) |
| Build step fails (e.g. TypeScript errors) | App code; the server was never contacted |

---

## 11. Operating it
| Task | How |
|---|---|
| Update the deploy hook | Change `scripts/melora-deploy` in the repo → review the diff → repeat 6.2 (syntax check, pre-flight, backup, install) → run *Deploy Melora* |
| Roll back the hook | `sudo cp -a /root/melora-deploy-backup/melora-deploy.<ts> /usr/local/sbin/melora-deploy` |
| Rotate app secrets | Update the GitHub secret → run *Deploy Melora* (the `.env` is rebuilt every deploy) |
| Rotate the DB password | Update `POSTGRES_PASSWORD` in GitHub → run *Deploy Melora*. The hook sets the DB role to it **before** replacing containers; if that fails, nothing is restarted |
| DB password emergency (app can't connect) | On the server: `make db-password SERVICE=melora` in the homelab repo, enter the value of the GitHub secret, then `docker restart melora-fullstack` |
| Rotate the Tailscale CI credential | Create a new one (2.4) → update `TS_CLIENT_ID`/`TS_AUDIENCE` → delete the old one |
| Audit who deployed | `sudo journalctl _COMM=sudo \| grep melora-deploy`; GitHub Actions run history |
| Temporarily block deploys | `sudo mv /etc/sudoers.d/melora-deploy /root/` (CI then fails with "a password is required"); move it back to re-enable |
| Move the project dir (e.g. to `/opt/melora`) | 1. `sudo install -d -o root -g root -m 0750 /opt/melora` 2. set `MELORA_PROJECT_DIR=/opt/melora` in `/etc/melora-deploy.conf` 3. update the `MELORA_PROJECT_DIR` secret (or delete it) 4. run *Deploy Melora*. Compose recreates the stack from the new dir with the same project name and volumes 5. once healthy, archive the old dir |
| Re-check everything | Run the checks in step 10 (3. and 4.) plus `id github-deploy`, `sudo passwd -S github-deploy`, `sudo sshd -T \| grep -i denyusers`, `stat -c '%U %a' /etc/melora-deploy.conf /usr/local/sbin/melora-deploy /etc/sudoers.d/melora-deploy` (expect `root 644`, `root 750`, `root 440`) |
| Repair drift | Repeat the step whose check failed. Every step is safe to repeat |
