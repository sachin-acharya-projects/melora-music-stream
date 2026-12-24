#!/bin/bash
# Container entrypoint: runs the FastAPI API, the background worker and nginx.
# If any of the three exits, the others are stopped and the container exits
# with that process's status so Docker's restart policy can recover it.
set -u

BACKEND_DIR=/app/backend
VENV_BIN="$BACKEND_DIR/.venv/bin"
# Python processes run unprivileged; nginx keeps a root master to bind :80.
RUN_AS=(setpriv --reuid=melora --regid=melora --init-groups)

PIDS=()

cleanup() {
    echo "Stopping processes..."
    for pid in "${PIDS[@]}"; do
        kill -TERM "$pid" 2>/dev/null
    done
    wait
}

trap 'cleanup; exit 0' SIGTERM SIGINT

cd "$BACKEND_DIR" || exit 1

# The data volume outlives the image. Volumes created before the Python
# processes ran unprivileged hold root-owned files (e.g. logs/app.log), which
# the melora user can't open, and the image's build-time chown never reaches an
# existing volume. Fix ownership on every start (only files that need it).
DATA_DIR=/app/data
mkdir -p "$DATA_DIR/downloads" "$DATA_DIR/cache" "$DATA_DIR/media/avatars" "$DATA_DIR/logs" \
    "$DATA_DIR/cache/xdg"
find "$DATA_DIR" -xdev \! -user melora -exec chown melora:melora {} + || {
    echo "Could not fix ownership of $DATA_DIR" >&2
    exit 1
}

# setpriv keeps root's HOME (/root), which melora can't write. Point the XDG
# cache (yt-dlp's solved YouTube signature functions, deno) at the data
# volume so it's writable and survives restarts; otherwise every stream
# request re-solves YouTube's JS challenges.
export XDG_CACHE_HOME="$DATA_DIR/cache/xdg"

echo "Starting FastAPI backend on 127.0.0.1:8000..."
"${RUN_AS[@]}" "$VENV_BIN/uvicorn" app.main:app \
    --host 127.0.0.1 --port 8000 \
    --proxy-headers --forwarded-allow-ips=127.0.0.1 &
PIDS+=($!)

echo "Starting background worker..."
"${RUN_AS[@]}" "$VENV_BIN/python" -m app.workers &
PIDS+=($!)

echo "Starting Nginx on port 80..."
nginx -g "daemon off;" &
PIDS+=($!)

# Wait for the first process to exit, then stop the rest.
wait -n "${PIDS[@]}"
status=$?
echo "A process exited with status $status; shutting down."
cleanup
exit "$status"
