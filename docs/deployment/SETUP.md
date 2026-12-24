# Melora deploy hook: setup guide

How to create the restricted deploy account (`github-deploy`) and install the root deploy
script (`melora-deploy`) that melora's CD calls. Everything is done by
`scripts/server/setup-melora-deploy.sh` in this repo. This guide explains what it does and which
commands to run. For the design, the security model and the audit, see `MELORA-DEPLOY.md`.

The self-hosted runner is a separate component: see the self-hosted runner's own docs (kept with the server setup, not in this repo). Melora's deploy
does **not** use it (it runs on GitHub-hosted `ubuntu-latest`).

---

## Prerequisites
- Docker + compose plugin, `python3`, `sudo`.
- Homelab stack running: shared `postgres` on `db_net`, Caddy on `proxy_net`, the private registry.
- Tailscale up with SSH and the server tag:
  `sudo tailscale up --ssh --hostname=<SERVER_HOST> --advertise-tags=tag:server`
- Run the commands below from the root of this repo (they use `scripts/melora-deploy`).

## Commands

| Goal | Command |
|---|---|
| **Harden the current setup** (existing server; CI keeps working) | `sudo bash scripts/server/setup-melora-deploy.sh` |
| **Fresh server** | `sudo bash scripts/server/setup-melora-deploy.sh` |
| Use a different script file | `sudo bash scripts/server/setup-melora-deploy.sh /path/to/melora-deploy` |
| Choose / move the deploy dir (recommended: root-owned `/opt/melora`) | `PROJECT_DIR=/opt/melora sudo -E bash scripts/server/setup-melora-deploy.sh` |

The project dir is chosen in this order: `PROJECT_DIR` → the value already pinned in
`/etc/melora-deploy.conf` → where `melora-fullstack` runs now → `/opt/melora`.

After running it, confirm with a real deploy: GitHub → melora repo → *Actions → Deploy
Melora → Run workflow*.

### Moving the deploy dir to `/opt/melora`
1. `PROJECT_DIR=/opt/melora sudo -E bash scripts/server/setup-melora-deploy.sh`
2. GitHub secret `MELORA_PROJECT_DIR` = `/opt/melora` (or delete that secret: the pinned value is used)
3. Run *Deploy Melora*. Compose recreates the stack from the new dir (same project name, same volumes).
4. When it's healthy, the old dir only holds reference files and can be archived.

## What the script changes

| Step | Change | Why |
|---|---|---|
| 1 | Creates `github-deploy` if missing (bash shell, home 0750). Locks its password. Removes it from `docker`/`sudo`/`adm`/`lxd`/`libvirt`. Moves any old `~/.ssh/authorized_keys` to the backup dir | Tailscale SSH needs a shell, but the account needs no credentials or group power |
| 2 | `/etc/ssh/sshd_config.d/10-deny-github-deploy.conf`: `DenyUsers github-deploy` (validated with `sshd -t`, then reload) | It can only be reached through Tailscale SSH (tailnet policy), never OpenSSH |
| 3 | Creates the project dir `root:root 0750` if missing; warns if it's user-owned | A user-owned dir lets that user change what root deploys |
| 4 | **Pre-flight:** checks the currently deployed `docker-compose.prod.yml` against the new compose policy; aborts if it would be rejected | The next CI deploy can't be blocked by surprise |
| 5 | Writes `/etc/melora-deploy.conf` (root 0644, pins `MELORA_PROJECT_DIR`), installs `/usr/local/sbin/melora-deploy` (root 0750), writes `/etc/sudoers.d/melora-deploy` (0440, `visudo`-checked) | The deploy hook |
| 6 | Prints groups, password state, `sudo -l`, Tailscale `RunSSH` | Verification |

Backups of the previous script, conf, sudoers and keys: `/root/melora-deploy-backup/`.

The sudo rule:
```
github-deploy ALL=(root) NOPASSWD: /usr/local/sbin/melora-deploy ""
```
`NOPASSWD` lets CI run it non-interactively. The workflow's `sudo -n` fails instead of
prompting. `""` means **no arguments** are accepted.

`/etc/melora-deploy.conf`:
```
MELORA_PROJECT_DIR=<PROJECT_DIR>
DEPLOY_USER=github-deploy
ALLOWED_NETWORKS="db_net proxy_net"
```

## Outside the server (check once)

**Tailscale policy** (admin console → Access controls). The SSH rule CI needs:

| Source | Destination | SSH as |
|---|---|---|
| `tag:ci` | `tag:server` | `github-deploy` |

Plus a network grant `tag:ci → tag:server` on `tcp:22`, `tcp:443` (registry) and ICMP, and
`tagOwners` for both tags. Never add `tag:server` to a rule with `autogroup:nonroot`.

**GitHub secrets** (melora repo → Settings → Secrets and variables → Actions):
`SERVER_HOST=<SERVER_HOST>`, `SERVER_USERNAME=github-deploy`,
`DEPLOY_SCRIPT_PATH=/usr/local/sbin/melora-deploy`, `MELORA_PROJECT_DIR=<PROJECT_DIR>` (or unset),
`REGISTRY_HOST`, `REGISTRY_IMAGE`, `MELORA_DOMAIN`, `TS_CLIENT_ID`, `TS_AUDIENCE`, and the app
secrets. `POSTGRES_PASSWORD` must equal the melora DB role's password in the homelab.
Full table: `MELORA-DEPLOY.md` §3.

## Verify
```bash
id github-deploy                          # groups: github-deploy users  (no docker/sudo)
sudo passwd -S github-deploy              # second field: L (locked)
sudo -l -U github-deploy                  # (root) NOPASSWD: /usr/local/sbin/melora-deploy ""
sudo sshd -T | grep -i denyusers          # contains github-deploy
cat /etc/melora-deploy.conf
tailscale debug prefs | grep RunSSH       # true
```
Then run *Deploy Melora* and check `docker ps` shows `melora-fullstack` (Redis is the shared homelab Valkey).

## Troubleshooting

| CI log message | Meaning / fix |
|---|---|
| `sudo: a password is required` | The sudo rule is missing or doesn't match `DEPLOY_SCRIPT_PATH` exactly; re-run the script |
| `sudo: ... is not allowed to execute ... as root` | The workflow passed arguments; the rule allows none |
| `MELORA_PROJECT_DIR from CI (...) differs from the pinned ...` | Set the GitHub secret to the pinned value, or delete the secret |
| `... is owned by 'X', expected 'github-deploy' — refusing` | Something other than CI created `/tmp/melora-docker-compose.prod.yml`. Inspect it, delete it, re-run |
| `compose file violates the deploy policy` + list | The new compose uses something blocked (privileged, host network, bind mount, published port, unknown network…). Change the compose file; if truly needed, change the policy in `melora-deploy` deliberately |
| `tailscale: ... failed to connect` / ping fails | Tailscale SSH off (`--ssh`), tag missing, or the tailnet policy doesn't allow `tag:ci` → `tag:server` |
| Build step fails (e.g. TypeScript errors) | App code; the server was never contacted |

## Roll back
The script prints the exact command at the end, e.g.:
```bash
sudo cp -a /root/melora-deploy-backup/melora-deploy.<timestamp> /usr/local/sbin/melora-deploy
sudo cp -a /root/melora-deploy-backup/sudoers.<timestamp> /etc/sudoers.d/melora-deploy
```
The account hardening (locked password, OpenSSH deny) doesn't affect CI and needs no rollback.
