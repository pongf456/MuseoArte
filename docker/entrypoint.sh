#!/bin/sh
set -eu

# Construye DATABASE_URL con percent-encoding si no viene definida.
# En Docker la fuente de verdad son las variables POSTGRES_*.
if [ -z "${DATABASE_URL:-}" ]; then
  DATABASE_URL="$(node /app/scripts/construir-database-url.mjs)"
  export DATABASE_URL
fi

exec "$@"
