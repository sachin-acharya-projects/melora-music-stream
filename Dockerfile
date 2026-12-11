# Stage 1: Build the React application
FROM node:24-slim AS build-frontend

RUN npm install -g pnpm@11.17.0

WORKDIR /app/frontend

# Keep the workspace root off the filesystem top level: with the member at
# ../libs/bug-reporter, a root like /frontend makes pnpm 11.17.0 silently skip
# the entire install (tsc ends up missing). /app/frontend + /app/libs avoids it.
# Also copy store packages instead of hard-linking (overlay2-safe) and never
# auto-(re)install inside `pnpm build`.
# NODE_ENV stays unset during install so devDependencies (tsc, vite) are
# installed; the build step itself runs with NODE_ENV=production.
ENV npm_config_package_import_method=copy
ENV npm_config_verify_deps_before_run=false

COPY frontend/package.json frontend/pnpm-lock.yaml frontend/pnpm-workspace.yaml ./
COPY libs/ /app/libs/
RUN pnpm install --frozen-lockfile
COPY frontend/ .
ENV VITE_BASE_URL=""
ARG VITE_ENABLE_BUGREPORTER=true
ENV VITE_ENABLE_BUGREPORTER=$VITE_ENABLE_BUGREPORTER
RUN NODE_ENV=production pnpm build

# Stage 2: Final image combining Frontend and Backend
FROM python:3.12-slim

# Install uv and system dependencies (nginx + ffmpeg for yt-dlp)
COPY --from=ghcr.io/astral-sh/uv:0.10.11 /uv /uvx /bin/
RUN apt-get update && apt-get install -y --no-install-recommends \
    nginx \
    ffmpeg \
    curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app/backend

# Backend: Install dependencies from the lockfile
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

# Copy Backend code
COPY backend/ /app/backend/

# Copy Frontend build from Stage 1
COPY --from=build-frontend /app/frontend/dist /usr/share/nginx/html

# Copy root Nginx configuration
COPY nginx.conf /etc/nginx/sites-available/default

# Entrypoint script to run both uvicorn and nginx
COPY scripts/start.sh /app/start.sh
RUN chmod +x /app/start.sh

# Environment variables
ENV PATH="/app/backend/.venv/bin:$PATH"
ENV PYTHONPATH=/app/backend
ENV DOWNLOADS_DIR=/app/data/downloads
ENV CACHE_DIR=/app/data/cache
ENV MEDIA_DIR=/app/data/media
ENV LOGS_DIR=/app/data/logs
# DATABASE_URL / REDIS_URL / secrets are supplied at runtime (compose or the
# deploy script); no credentials are baked into the image.
ENV PYTHONUNBUFFERED=1

# Unprivileged user for the Python processes (API + worker). nginx keeps its
# root master process only to bind :80; its workers already drop to www-data.
RUN useradd --system --uid 10001 --home /app melora \
    && mkdir -p /app/data/downloads /app/data/cache /app/data/media/avatars /app/data/logs \
    && chown -R melora:melora /app/data

HEALTHCHECK --interval=15s --timeout=5s --start-period=120s --retries=5 \
    CMD curl -fsS http://localhost/api/v1/health >/dev/null || exit 1

# Port mapping is handled in docker-compose.yml or at runtime
ENTRYPOINT ["/app/start.sh"]
