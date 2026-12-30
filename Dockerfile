# syntax=docker/dockerfile:1

FROM node:24-bookworm AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@12.4.1 --activate

# Dependencias completas (incluye devDependencies para build, migración y seed).
FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Build de Next.js y fuente necesaria para el servicio de migración/seed.
FROM deps AS builder
COPY . .
RUN pnpm build

# Imagen final ligera: solo salida standalone, ejecutada como usuario no root.
FROM node:24-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3000 \
    HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/scripts/construir-database-url.mjs ./scripts/construir-database-url.mjs
COPY --chown=nextjs:nodejs docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh

USER nextjs
EXPOSE 3000
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["node", "server.js"]

# Target usado por el servicio one-shot de migración y seed (docker compose).
FROM builder AS migrator
COPY docker/entrypoint.sh /usr/local/bin/entrypoint.sh
RUN chmod +x /usr/local/bin/entrypoint.sh
ENTRYPOINT ["/usr/local/bin/entrypoint.sh"]
CMD ["sh", "-c", "pnpm db:migrate && pnpm db:seed"]

# Target para cloudflared con validación explícita del token.
FROM cloudflare/cloudflared:latest AS cloudflared-bin
FROM alpine:3.20 AS cloudflared
COPY --from=cloudflared-bin /usr/local/bin/cloudflared /usr/local/bin/cloudflared
COPY docker/cloudflared-entrypoint.sh /entrypoint.sh
RUN chmod +x /entrypoint.sh && adduser -D -u 1001 tunnel
USER tunnel
ENTRYPOINT ["/entrypoint.sh"]
