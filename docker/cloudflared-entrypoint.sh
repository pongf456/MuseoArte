#!/bin/sh
set -eu

if [ -z "${TUNNEL_TOKEN:-}" ]; then
  echo "ERROR: CLOUDFLARE_TUNNEL_TOKEN no esta definido en .env. El tunel no se iniciara; db/app siguen disponibles en local." >&2
  exit 1
fi

exec /usr/local/bin/cloudflared tunnel --no-autoupdate run --token "$TUNNEL_TOKEN"
