# MuseoArte

Sistema de gestión museística construido con Next.js (App Router), TypeScript,
Tailwind CSS, shadcn/ui y PostgreSQL con Drizzle ORM.

## Requisitos

- [Docker](https://docs.docker.com/engine/install/) con el plugin `docker compose`.
- [pnpm](https://pnpm.io/) 12.4.1 para ejecutar tareas fuera de Docker (desarrollo, tests).
- Cuenta de Cloudflare con dominio y túnel (solo para publicación externa).

## Variables de entorno

Copia `.env.example` a `.env` y completa los valores reales:

```bash
cp .env.example .env
```

| Variable | Descripción |
| --- | --- |
| `POSTGRES_USER` | Usuario de PostgreSQL. |
| `POSTGRES_PASSWORD` | Contraseña de PostgreSQL y del usuario de la app (obligatoria, ≥ 12 caracteres, sin placeholders). Se escribe **en claro**: el entrypoint de los contenedores la codifica al construir `DATABASE_URL`. |
| `POSTGRES_DB` | Nombre de la base de datos. |
| `DATABASE_URL` | Solo para desarrollo local sin Docker. En Docker Compose no se define en el `.env`: se deriva de `POSTGRES_*` dentro de los contenedores. Si se escribe a mano, la contraseña debe ir percent-encoded (`@`→`%40`, `:`→`%3A`, `/`→`%2F`, `#`→`%23`, `+`→`%2B`, `)`→`%29`); la app valida el formato al arrancar. |
| `APP_PORT` | Puerto local publicado por la app en `127.0.0.1` (por defecto `3000`). |
| `SEED_ADMIN_PASSWORD` | Contraseña del administrador inicial (obligatoria, ≥ 12 caracteres, se hashea con argon2). |
| `SEED_ADMIN_EMAIL` | Correo del administrador inicial (opcional). |
| `SEED_ADMIN_FULL_NAME` | Nombre del administrador inicial (opcional). |
| `SEED_DEMO_PASSWORD` | Contraseña de los usuarios demo por rol (`operador@`, `curador@`, `inventario@`, `guia@museoarte.local`); obligatoria, ≥ 12 caracteres, sin placeholders y distinta de la de admin (no hay fallback). |
| `SEED_TICKET_*_DISCOUNT` | Descuentos de los tipos de entrada (opcional). |
| `CLOUDFLARE_TUNNEL_TOKEN` | Token del túnel de Cloudflare (opcional; vacío = solo local). |

> **Seguridad:** nunca versiones `.env` ni compartas sus secretos. `.gitignore`
> ignora `.env*` salvo `.env.example`. Rota cualquier contraseña o token que se
> haya expuesto.
>
> **Secretos obligatorios:** `SESSION_SECRET` y `TICKET_SIGNING_SECRET` se validan
> al arranque (mínimo 32 caracteres, sin placeholders ni valores repetitivos);
> genera cada uno con `openssl rand -base64 48` y las contraseñas de seed con
> `openssl rand -base64 24`. La app falla al iniciar si detecta valores vacíos,
> cortos o de ejemplo. Los usuarios demo siguen activos también en producción
> (despliegue académico), siempre con `SEED_DEMO_PASSWORD` propia y fuerte.
>
> **Contraseña de PostgreSQL:** `POSTGRES_PASSWORD` se escribe en claro aunque
> contenga `+`, `/`, `=`, `@` o `#`; el entrypoint de los contenedores la
> percent-encodea al construir `DATABASE_URL`. Si se define `DATABASE_URL` a mano
> (desarrollo local sin Docker), la app valida al arrancar que sea una URL
> `postgres://` parseable y falla con un mensaje explícito si contiene caracteres
> reservados sin codificar.

## Puesta en marcha con Docker Compose

```bash
# Construir y levantar todo (db, migración+seed, app y cloudflared)
docker compose up -d --build

# Ver estado de los servicios
docker compose ps

# Seguir logs
docker compose logs -f app
```

La app queda disponible en `http://127.0.0.1:${APP_PORT}` (por defecto `http://127.0.0.1:3000`; el puerto se publica solo en loopback). El acceso externo se realiza exclusivamente a través del túnel de Cloudflare, que apunta a `http://app:3000` por la red interna de Compose.

Servicios:

- `db`: PostgreSQL 17 con volumen persistente `db_data` y healthcheck `pg_isready`.
- `migrate`: tarea one-shot que espera a que `db` esté sana, aplica migraciones
  (`pnpm db:migrate`) y ejecuta el seed idempotente (`pnpm db:seed`). `app` solo
  arranca cuando `migrate` termina con éxito.
- `app`: imagen standalone de Next.js ejecutada como usuario no root.
- `migrate` y `app` usan el entrypoint `docker/entrypoint.sh`: si `DATABASE_URL`
  no está definida, la construye con `scripts/construir-database-url.mjs` a partir
  de `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_HOST` y
  `POSTGRES_PORT` aplicando percent-encoding, y después ejecuta el comando
  original de la imagen. Por eso el `.env` nunca necesita una URL codificada a
  mano.
- `cloudflared`: túnel de Cloudflare. Si `CLOUDFLARE_TUNNEL_TOKEN` está vacío,
  el servicio falla con un mensaje claro pero `db` y `app` siguen disponibles en
  local. El token se configura en `.env`, nunca en el repositorio.

### Detener y limpiar

```bash
# Detener sin borrar datos
docker compose down

# Detener y borrar también el volumen de PostgreSQL (pierde datos)
docker compose down -v
```

## Migraciones y seed

Se ejecutan automáticamente en el servicio `migrate` al levantar el entorno.
El seed es idempotente: puede ejecutarse varias veces sin duplicar roles,
tipos de entrada, idiomas ni el usuario inicial. Además carga un catálogo demo
determinista y no destructivo (ubicaciones, museos externos, obras, exposiciones
y asociaciones) y usuarios demo activos para los cuatro roles (operador, curador,
encargado de inventario y guía) para que el portal público y el backoffice
tengan datos visibles desde el primer arranque. Más detalle en [`database/README.md`](database/README.md).

Reaplicar manualmente:

```bash
docker compose run --rm migrate
```

Para desarrollar fuera de Docker:

```bash
pnpm db:migrate
pnpm db:seed
```

## Respaldo de la base de datos

El servicio `db` monta `./backups` en `/backups` dentro del contenedor. Los
respaldos se guardan en el host (ignorados por git salvo `.gitkeep`):

```bash
# Crear respaldo comprimido
docker compose exec -T db pg_dump -U "${POSTGRES_USER:-museoarte}" "${POSTGRES_DB:-museoarte}" \
  | gzip > backups/museoarte-$(date +%F-%H%M).sql.gz

# Restaurar (con el servicio db levantado)
gunzip -c backups/museoarte-FECHA.sql.gz \
  | docker compose exec -T db psql -U "${POSTGRES_USER:-museoarte}" "${POSTGRES_DB:-museoarte}"
```

Se recomienda programar el `pg_dump` con cron del host según el plan de
mantenimiento y verificar periódicamente la restauración.

## Desarrollo local (sin Docker)

```bash
pnpm install
pnpm dev
# validaciones
pnpm typecheck            # typecheck incremental completo
pnpm lint                 # ESLint completo con caché
pnpm test --run           # suite completa de Vitest
pnpm build

# validaciones acotadas a los archivos cambiados/no rastreados
pnpm test:changed         # solo pruebas relacionadas con el código cambiado
pnpm lint:changed         # solo ESLint sobre código cambiado
pnpm check:changed        # test:changed + lint:changed + typecheck
```
