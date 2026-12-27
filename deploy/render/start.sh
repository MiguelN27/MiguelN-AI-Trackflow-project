#!/bin/sh
# Start the TrackFlow API on Render. Safe to repeat on each start.
set -eu

# A paid server's disk belongs to root, and the API runs as `app`.
mkdir -p /app/var
chown -R app:app /app/var
export HOME=/app/var

exec setpriv --reuid=app --regid=app --init-groups python -m deploy.render.start
