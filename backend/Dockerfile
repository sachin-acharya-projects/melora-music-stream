FROM python:3.12-slim

# uv (pinned) and ffmpeg for yt-dlp audio extraction
COPY --from=ghcr.io/astral-sh/uv:0.10.11 /uv /uvx /bin/
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

COPY . .

ENV PATH="/app/.venv/bin:$PATH" \
    PYTHONPATH=/app \
    DOWNLOADS_DIR=/app/data/downloads \
    CACHE_DIR=/app/data/cache \
    MEDIA_DIR=/app/data/media \
    LOGS_DIR=/app/data/logs \
    DATABASE_URL=sqlite:////app/data/melora.db \
    REDIS_URL=redis://redis:6379/0

RUN useradd --create-home --uid 1000 melora \
    && mkdir -p /app/data \
    && chown -R melora:melora /app/data
USER melora

HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
    CMD python -c "import urllib.request,sys; sys.exit(urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health', timeout=4).status != 200)"

# API (runs migrations on startup). Run the workers as a second container/process
# with: python -m app.workers
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--proxy-headers"]
