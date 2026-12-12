#!/usr/bin/env bash
#
# setup-melora-deploy.sh — create the restricted deploy account and install the
# melora deploy hook. Idempotent: on a fresh server it creates everything, on an
# existing one it brings it to the hardened state without breaking CI.
#
#   sudo bash setup-melora-deploy.sh [path/to/melora-deploy]
#     default script source: ./melora-deploy next to this file
#   PROJECT_DIR=/opt/melora sudo -E bash setup-melora-deploy.sh   # choose the deploy dir
#
# Result:
#   github-deploy   normal user (Tailscale SSH needs a shell), password locked, no SSH keys,
#                   NOT in docker/sudo/adm, OpenSSH login denied (DenyUsers). Reachable only via
#                   Tailscale SSH from tag:ci (tailnet policy).
#   /usr/local/sbin/melora-deploy   root:root 0750
#   /etc/melora-deploy.conf         root:root 0644, pins MELORA_PROJECT_DIR
#   /etc/sudoers.d/melora-deploy    github-deploy may run exactly that script, no arguments
#
# Before switching scripts it checks that the currently deployed compose file passes the
# new policy, so the next CI deploy can't be blocked by surprise. Backups for rollback go
# to /root/melora-deploy-backup/.
#
set -euo pipefail
trap 'echo "ERROR: $(basename "$0") stopped at line $LINENO (command: $BASH_COMMAND)" >&2' ERR
[[ $EUID -eq 0 ]] || { echo "run with sudo" >&2; exit 1; }

HERE="$(cd "$(dirname "$0")" && pwd)"
SRC="${1:-$HERE/../melora-deploy}"     # scripts/melora-deploy in this repo
DEPLOY_USER="${DEPLOY_USER:-github-deploy}"
DST=/usr/local/sbin/melora-deploy
CONF=/etc/melora-deploy.conf
SUDOERS=/etc/sudoers.d/melora-deploy
SSHD_DROPIN=/etc/ssh/sshd_config.d/10-deny-github-deploy.conf
BACKUP=/root/melora-deploy-backup
TS=$(date +%Y%m%d-%H%M%S)
log() { printf '\n== %s\n' "$*"; }

[[ -f $SRC ]] && bash -n "$SRC" || { echo "deploy script not found or invalid: $SRC" >&2; exit 1; }
install -d -m 0700 "$BACKUP"

# Project dir: explicit > already pinned > where melora runs now > /opt/melora
if [[ -z ${PROJECT_DIR:-} ]]; then
  # (|| true: on a first install the conf doesn't exist yet; with pipefail that must not abort)
  PROJECT_DIR="$( { sed -n 's/^MELORA_PROJECT_DIR=//p' "$CONF" 2>/dev/null || true; } | tail -1)"
fi
if [[ -z ${PROJECT_DIR:-} ]]; then
  PROJECT_DIR="$(docker inspect -f '{{index .Config.Labels "com.docker.compose.project.working_dir"}}' melora-fullstack 2>/dev/null || true)"
fi
PROJECT_DIR="${PROJECT_DIR:-/opt/melora}"

# --- 1. deploy account ---------------------------------------------------------
log "account: $DEPLOY_USER"
if ! id "$DEPLOY_USER" >/dev/null 2>&1; then
  useradd --create-home --user-group --shell /bin/bash "$DEPLOY_USER"
fi
passwd -l "$DEPLOY_USER" >/dev/null
for g in docker sudo adm lxd libvirt; do
  grep -qw -- "$g" <<<"$(id -nG "$DEPLOY_USER")" && gpasswd -d "$DEPLOY_USER" "$g"
done
home="$(getent passwd "$DEPLOY_USER" | cut -d: -f6)"
chmod 0750 "$home"
if [[ -s $home/.ssh/authorized_keys ]]; then
  # CI uses Tailscale SSH (no keys). Old OpenSSH keys are a leftover way in.
  mv "$home/.ssh/authorized_keys" "$BACKUP/authorized_keys.$DEPLOY_USER.$TS"
  echo "moved old authorized_keys to $BACKUP/"
fi
id "$DEPLOY_USER"

# --- 2. OpenSSH: the deploy account can't log in (Tailscale SSH is separate) ---------
log "OpenSSH DenyUsers: $DEPLOY_USER"
echo "# Managed by setup-melora-deploy.sh — the deploy account never logs in via OpenSSH.
# (Tailscale SSH is handled by tailscaled and is governed by the tailnet policy.)
DenyUsers $DEPLOY_USER" > "$SSHD_DROPIN.new"
mv "$SSHD_DROPIN.new" "$SSHD_DROPIN"; chmod 0644 "$SSHD_DROPIN"
sshd -t && systemctl reload ssh
sshd -T 2>/dev/null | grep -i '^denyusers'

# --- 3. project dir ----------------------------------------------------------------
log "project dir: $PROJECT_DIR"
if [[ ! -d $PROJECT_DIR ]]; then
  install -d -o root -g root -m 0750 "$PROJECT_DIR"
fi
owner="$(stat -c %U "$PROJECT_DIR")"
[[ $owner == root ]] || echo "NOTE: $PROJECT_DIR is owned by '$owner' (that user can change what root deploys). Prefer a root-owned dir, e.g. PROJECT_DIR=/opt/melora (then update the MELORA_PROJECT_DIR secret)."

# --- 4. pre-flight: current compose must pass the new policy -------------------------
if [[ -f $PROJECT_DIR/docker-compose.prod.yml ]]; then
  log "pre-flight policy check on the deployed compose file"
  POLICY="$(sed -n "/^POLICY_PY=\"\$(cat <<'PY'\$/,/^PY\$/p" "$SRC" | sed '1d;$d')"
  [[ -n $POLICY ]] || { echo "policy block not found in $SRC" >&2; exit 1; }
  tmpenv="$(mktemp)"
  printf 'REGISTRY_NAMESPACE=x/y:z\nMELORA_DOMAIN=example.invalid\nJWT_SECRET_KEY=x\nPOSTGRES_PASSWORD=x\n' > "$tmpenv"
  docker compose -f "$PROJECT_DIR/docker-compose.prod.yml" --env-file "$tmpenv" config --format json 2>/dev/null \
    | ALLOWED_NETWORKS="db_net proxy_net" python3 -I -c "$POLICY" \
    || { rm -f "$tmpenv"; echo "current compose would be REJECTED — fix it first; nothing changed" >&2; exit 1; }
  rm -f "$tmpenv"
  echo "current compose passes the policy"
fi

# --- 5. config, script, sudoers -------------------------------------------------------
log "$CONF"
[[ -f $CONF ]] && cp -a "$CONF" "$BACKUP/melora-deploy.conf.$TS"
cat > "$CONF" <<EOF
# Read by $DST (parsed, not sourced). Root-owned; must not be writable by others.
# MELORA_PROJECT_DIR must equal the MELORA_PROJECT_DIR GitHub secret (or remove that secret).
MELORA_PROJECT_DIR=$PROJECT_DIR
DEPLOY_USER=$DEPLOY_USER
ALLOWED_NETWORKS="db_net proxy_net"
EOF
chown root:root "$CONF"; chmod 0644 "$CONF"
cat "$CONF"

log "$DST"
[[ -f $DST ]] && cp -a "$DST" "$BACKUP/melora-deploy.$TS"
install -o root -g root -m 0750 "$SRC" "$DST"

log "$SUDOERS"
[[ -f $SUDOERS ]] && cp -a "$SUDOERS" "$BACKUP/sudoers.$TS"
tmp="$(mktemp)"
cat > "$tmp" <<EOF
# Managed by setup-melora-deploy.sh. The deploy account may run exactly one
# root-owned script, with no arguments (""). Nothing else.
$DEPLOY_USER ALL=(root) NOPASSWD: $DST ""
EOF
visudo -cf "$tmp" >/dev/null
install -o root -g root -m 0440 "$tmp" "$SUDOERS"; rm -f "$tmp"
visudo -c >/dev/null

# --- 6. verify ------------------------------------------------------------------------
log "verify"
echo "groups:        $(id -nG "$DEPLOY_USER")"
echo "password:      $(passwd -S "$DEPLOY_USER" | awk '{print $2}')   (L = locked)"
sudo -l -U "$DEPLOY_USER" | sed -n '/may run/,$p'
echo "tailscale ssh: $(tailscale debug prefs 2>/dev/null | grep -o '"RunSSH": [a-z]*')"
echo
echo "Next: run 'Deploy Melora' (Actions → Run workflow) to confirm."
echo "Rollback: sudo cp -a $BACKUP/melora-deploy.$TS $DST && sudo cp -a $BACKUP/sudoers.$TS $SUDOERS"
