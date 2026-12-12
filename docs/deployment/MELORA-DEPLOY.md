# Melora deployment: setup, security controls, audit

This file, `SETUP.md`, `scripts/melora-deploy` and `scripts/server/setup-melora-deploy.sh` belong to the **melora
project** (commit them to the melora repo, e.g. `docs/` and `scripts/`). The self-hosted
runner is a separate component with its own docs: the self-hosted runner's own docs (kept with the server setup, not in this repo).

Placeholders: `<MELORA_DOMAIN>`, `<REGISTRY_HOST>` (registry's Caddy hostname),
`<SERVER_HOST>` (server's tailnet name, e.g. `homeserver`), `<TAILNET>`, `<PROJECT_DIR>`.

---

## 1. How a deploy works

```
push to main ──► GitHub-hosted runner (ubuntu-latest)
                  │ 1. joins the tailnet as tag:ci   (tailscale/github-action, OIDC)
                  │ 2. docker build + push ─────────► <REGISTRY_HOST> (homelab registry via Caddy, HTTPS)
                  │ 3. tailscale ssh github-deploy@<SERVER_HOST>
                  │      cat > /tmp/melora-docker-compose.prod.yml
                  │ 4. tailscale ssh github-deploy@<SERVER_HOST>
                  │      sudo -n /usr/local/sbin/melora-deploy   < .env built from GitHub secrets
                  ▼
server: melora-deploy (root) ─ verify upload ─ write .env 0600 ─ policy-check compose ─
        sync DB password ─ pull ─ up -d ─ health-check ─ promote admin ─ prune ─ delete .env
```

| Piece | Where | Owner |
|---|---|---|
| `deploy.yml` | melora repo `.github/workflows/` | melora |
| `melora-deploy` | melora repo `scripts/` → server `/usr/local/sbin/melora-deploy` | melora |
| `/etc/melora-deploy.conf` | server | melora (installed by admin) |
| `github-deploy` user + sudo rule | server | melora (installed by admin) |
| Tailscale SSH on the host, `tag:server` | server (`tailscale up --ssh --advertise-tags=tag:server`) | homelab |
| Postgres (`db_net`), Caddy (`proxy_net`), registry | homelab stack | homelab |
| melora DB + role | homelab `external-services.conf` (created once) | homelab |
| melora DB **password** | GitHub secret `POSTGRES_PASSWORD`; the hook sets the role to it on every deploy | melora |

### Rotating the database password
Change `POSTGRES_PASSWORD` in GitHub (melora repo → Settings → Secrets), then run *Deploy Melora*.
Nothing to do on the server:
- **Before** any container is replaced, the hook sets the Postgres role (`DB_ROLE` in
  `/etc/melora-deploy.conf`, default `melora`) to that value.
- The password travels on stdin and never appears in argv or logs.
- The role name comes from the root-owned config, never from CI, so CI can only change melora's own
  password.
- If the sync fails, the deploy stops and the running app keeps working.
- Running it on every deploy is idempotent: the same password is simply set again.

(Before this step, rotating meant changing the GitHub secret **and** the DB role by hand. The
2026-12-11 outage was the secret changed without the role.)

## 2. Security model

Anything that can run `melora-deploy` effectively controls containers on the server, so the
controls are layered:

| Layer | Control |
|---|---|
| Who can start a deploy | Only a push to `main` (or a manual dispatch) in the melora repo. Protect `main`. |
| Network | The runner reaches the server only through Tailscale, as `tag:ci`. The ACL allows `tag:ci` → `tag:server` on 22 (SSH) and 443 (registry) only. The server publishes no SSH/registry ports outside the tailnet. |
| Login | **Tailscale SSH**: no keys on disk. The SSH policy maps `tag:ci` to the single local user `github-deploy`. |
| Local account | `github-deploy`: no password, **not** in `docker` or `sudo`. Its only privilege is one sudo rule. |
| Privilege | `github-deploy ALL=(root) NOPASSWD: /usr/local/sbin/melora-deploy ""`: exactly one root-owned script, **no arguments**. |
| Script | Pinned project dir (`/etc/melora-deploy.conf`). The staged compose file must be a regular file owned by `github-deploy`. The compose policy blocks privileged mode, host namespaces, devices, `cap_add`, bind mounts, `docker.sock`, published ports and unknown external networks. |
| Secrets | The `.env` arrives on stdin, is written 0600 and is deleted on exit (EXIT trap). |
| Exposure | No host ports; reachable only via Caddy on `<MELORA_DOMAIN>` over the tailnet. |

## 3. Setup

Step-by-step commands, what each step changes, verification, troubleshooting and
rollback: **`SETUP.md`** (runs `scripts/server/setup-melora-deploy.sh`). The reference tables below are
what that guide checks against.

### 3.1 Tailscale policy (admin console → Access controls)
Current rules (verified 2026-11-24):

| Source | Destination | SSH as | Purpose |
|---|---|---|---|
| admins (`autogroup:admin`) | admin-owned devices | `autogroup:nonroot` | your own machines |
| `tag:ci` | `tag:server` | `github-deploy` | melora CD |

This is correctly scoped:
- CI can log in **only** as `github-deploy`.
- The admin rule does **not** reach `homeserver`. Tagged devices aren't owned by a user, so
  no `autogroup:nonroot` login exists on the server. You use OpenSSH over `tailscale0` instead.

Keep it that way: never add `tag:server` to a rule with `autogroup:nonroot`. That would also
allow logins as `ghrunner` and `github-deploy`. Optionally use `"action": "check"` on the
admin rule (periodic re-auth).

Matching network grant and tag owners:
```jsonc
"tagOwners": { "tag:ci": ["autogroup:admin"], "tag:server": ["autogroup:admin"] },
"grants": [ {"src": ["tag:ci"], "dst": ["tag:server"], "ip": ["tcp:22", "tcp:443", "icmp:*"]} ]
```
The OAuth client behind `TS_CLIENT_ID` should only be allowed to create `tag:ci` devices.

### 3.2 GitHub secrets (melora repo → Settings → Secrets and variables → Actions)
| Secret | Value |
|---|---|
| `SERVER_HOST` | `<SERVER_HOST>` (tailnet name, not an IP) |
| `SERVER_USERNAME` | `github-deploy` |
| `DEPLOY_SCRIPT_PATH` | `/usr/local/sbin/melora-deploy` |
| `MELORA_PROJECT_DIR` | `<PROJECT_DIR>` (= the pinned value; a mismatch fails the deploy on purpose) |
| `REGISTRY_HOST` / `REGISTRY_IMAGE` | `<REGISTRY_HOST>` / `melora-fullstack:latest` |
| `MELORA_DOMAIN` | `<MELORA_DOMAIN>` |
| `TS_CLIENT_ID`, `TS_AUDIENCE` | Tailscale OAuth client |
| `POSTGRES_PASSWORD` | must equal the melora DB role's password in the homelab |
| `JWT_SECRET_KEY`, `GOOGLE_*`, `ROOT_ADMIN_EMAIL` | app secrets |

---

## 4. Self-hosted runner

Not used by the melora deploy. The runner (`ghrunner`) is a separate component. Setup,
hardening, usage rules and its audit: the self-hosted runner's own docs (kept with the server setup, not in this repo).

---

## 5. Audit (2026-11-24)

### melora-deploy + workflow
| # | Sev | Finding | Status |
|---|---|---|---|
| D1 | High | Project dir came from CI-supplied stdin (`MELORA_PROJECT_DIR`), so the caller chose where root creates dirs and writes `.env`/compose files. | Fix (hardened script): pinned in `/etc/melora-deploy.conf`; unsafe paths refused |
| D2 | High | The compose file runs as root with no checks. Whoever controls CI (push to `main`, a stolen `TS_CLIENT_ID`, a compromised action) could deploy `privileged: true` or mount `/` and own the host. | Mitigated: compose policy check. Also protect `main` and pin actions by SHA |
| D3 | Med | Staged file in world-writable `/tmp` was installed without checking owner/type. Other local users (incl. `ghrunner`) could pre-plant it. Kernel `protected_regular/symlinks` limit this, but it isn't enforced by the script. | Fix: must be a regular file owned by `github-deploy`, ≤256 KB |
| D4 | Low | Root wrote a predictable `/tmp/melora-make-admin.log`. | Fix: `mktemp` |
| D5 | Low | Sudo rule allowed arbitrary arguments. | Fix: `""` (no arguments) |
| D6 | Low | `die` was called before it was defined (empty-stdin path). | Fix (hardened script) |
| D7 | Med | Project dir is inside a user's home (`~/Desktop/...`), so that user can modify what root deploys between runs. | Recommend `/opt/melora` (root 0750): change conf + secret together |
| D8 | Info | Melora is not behind Authentik. **Intentional** (own login: Google OAuth + JWT; tailnet-only via the homelab firewall). The compose comment still claims otherwise. | Fix the comment (`TODO.md` item 3) |
| D9 | Low | `tailscale/github-action@v4` and other actions are pinned by tag, not SHA. Repo allows all actions. | Recommend SHA pinning |
| D10 | Low | Secrets are interpolated with `${{ secrets.X }}` inside `run:`. A value with quotes/newlines could break or inject into the script. | Recommend passing via `env:` |
| D11 | Info | `BACKEND_CORS_ORIGINS` defaults to `["*"]`. | Set to `https://<MELORA_DOMAIN>` |
| D12 | Info | Container env (incl. DB password, JWT key) is visible to anyone in the `docker` group via `docker inspect`. | Keep the docker group minimal (the self-hosted runner's own docs (kept with the server setup, not in this repo), R1) |
| D13 | Low | `github-deploy` could also have been reached through OpenSSH if it had keys (it logged in via OpenSSH in August 2026). | Fix: `setup-melora-deploy.sh`: password locked, old keys moved away, `DenyUsers` |
| ✓ | | Tailscale SSH policy: `tag:ci` → `tag:server` only as `github-deploy`; the admin `autogroup:nonroot` rule doesn't apply to the tagged server. | Good |
| ✓ | | `.env` 0600 + EXIT-trap removal; `github-deploy` not in docker/sudo; Tailscale-only access; no host ports. | Good |

### ghrunner
See the self-hosted runner's own docs (kept with the server setup, not in this repo) → *Security audit*.

### Status at audit time
- **The fixes above are applied by running `scripts/server/setup-melora-deploy.sh`** (see `SETUP.md`).
  Until then the old setup is still live.
- Runner `homeserver`: **online, idle**, v2.338.2. **No workflow uses it yet**
  (`deploy.yml` is `runs-on: ubuntu-latest`), so hardening it cannot affect deploys.
- Deploy pipeline: last infrastructure-complete run succeeded 2026-11-23 17:55. The
  18:38 failure was a TypeScript error in `src/pages/Artists.tsx` (build stage), not the
  pipeline.
- The hardened `melora-deploy` accepts the current `docker-compose.prod.yml` unchanged
  (tested), so it is drop-in for the current workflow.
