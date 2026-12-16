#!/bin/sh
set -eu
if [ -z "${SECRET_KEY:-}" ]; then
    umask 077
    if [ ! -s /data/secret ]; then
        python -c "import secrets; print(secrets.token_urlsafe(64))" > /data/secret
    fi
    export SECRET_KEY="$(cat /data/secret)"
fi
python manage.py migrate --noinput
python manage.py collectstatic --noinput
if [ "${SEED_DEMO:-1}" = 1 ] && [ ! -f /data/seeded ]; then
    python manage.py seed
    touch /data/seeded
fi
exec waitress-serve --listen=0.0.0.0:8000 config.wsgi:application
