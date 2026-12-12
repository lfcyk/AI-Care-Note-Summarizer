#!/bin/sh
set -e

# Apply migrations on start when asked to (set on the web service only).
if [ "${RUN_MIGRATIONS:-0}" = "1" ]; then
  python manage.py migrate --noinput
fi

exec "$@"
