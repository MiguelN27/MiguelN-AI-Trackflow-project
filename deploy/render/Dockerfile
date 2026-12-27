# The TrackFlow API on Render: the whole repository, one process, no --reload.
# services/Dockerfile stays the development image that docker-compose.yml uses.
FROM python:3.11-slim

ENV PYTHONUNBUFFERED=1
WORKDIR /app

# Everything is compiled while building, so a very small CPU starts much faster.
RUN pip install --no-cache-dir uv
COPY requirements.txt pyproject.toml ./
RUN uv pip install --system --no-cache --compile-bytecode -r requirements.txt
RUN python -m nltk.downloader -d /usr/local/share/nltk_data punkt punkt_tab

COPY . .
RUN uv pip install --system --no-cache --no-deps --editable .
RUN python -m compileall -q services data scripts packages
RUN useradd --system --uid 10001 --user-group --no-create-home --home-dir /app/var \
        --shell /usr/sbin/nologin app

# Starts as root only to hand /app/var to `app`; start.sh then drops to `app`.
CMD ["sh", "/app/deploy/render/start.sh"]
