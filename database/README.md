# Base de datos (Drizzle ORM)

El esquema tipado de Drizzle vive en `database/schema.ts` y replica las 17 tablas
de `database/schema.sql`. Las migraciones generadas se guardan en
`database/migrations/`. Los scripts `database/schema.sql` y `database/seed.sql`
se conservan como referencia del diseño original.

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `DATABASE_URL` | Sí | Cadena de conexión PostgreSQL, p. ej. `postgres://usuario:clave@localhost:5432/museoarte`. |
| `SEED_ADMIN_PASSWORD` | Sí (solo seed) | Contraseña en texto plano del usuario inicial; se hashea con argon2 antes de guardarla. |
| `SEED_ADMIN_EMAIL` | No | Correo del usuario inicial. Por defecto `admin@museoarte.local`. Se normaliza a minúsculas. |
| `SEED_ADMIN_FULL_NAME` | No | Nombre completo del usuario inicial. Por defecto `Administrador`. |
| `SEED_TICKET_GENERAL_DISCOUNT` | No | Descuento (%) de General. Por defecto `0`. |
| `SEED_TICKET_STUDENT_DISCOUNT` | No | Descuento (%) de Estudiante. Por defecto `20`. |
| `SEED_TICKET_SENIOR_DISCOUNT` | No | Descuento (%) de Tercera edad. Por defecto `50`. |

Si falta `DATABASE_URL` o `SEED_ADMIN_PASSWORD`, el script aborta con un mensaje
claro. No versiones archivos `.env` con credenciales reales.

## Flujo

```bash
# 1. Generar la migración a partir de database/schema.ts (solo tras cambiar el esquema)
pnpm db:generate

# 2. Aplicar migraciones pendientes sobre la base configurada
pnpm db:migrate

# 3. Sembrar catálogos y usuario inicial (idempotente)
pnpm db:seed
```

El seed puede ejecutarse varias veces sin duplicar filas: roles, tipos de
entrada, idiomas y usuario inicial usan `ON CONFLICT DO NOTHING`, y la asignación
de roles del administrador se inserta con `ON CONFLICT DO NOTHING` sobre la PK
compuesta `(user_id, role_id)`. Si el usuario ya existe, su contraseña no se
sobrescribe.
