---
tipo: historia-de-usuario
id: US-003
epica: "E01 — Habilitadores técnicos"
rol: Equipo de desarrollo
casos_de_uso: []
prioridad: Should
justificacion_prioridad: "Permite entregar y evaluar el sistema de forma reproducible, pero no bloquea el desarrollo funcional local."
estimacion: 3
dependencias: [US-001, US-002]
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-003 — Configurar Docker Compose y publicación

**Historia:** Como **Equipo de desarrollo**, quiero **ejecutar aplicación, PostgreSQL y túnel de Cloudflare con Docker Compose** para **desplegar el sistema de forma reproducible y segura para la evaluación**.

## Precondiciones

- US-001 y US-002 completadas.
- Cuenta y dominio disponibles en Cloudflare para el túnel.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; infraestructura (`docker-compose.yml`, Dockerfile, variables de entorno, volumen de PostgreSQL).
- **Estados o campos clave:** No aplica.
- **Reglas/invariantes:** credenciales y secretos solo por variables de entorno; volumen persistente para la base; una sola instancia de aplicación.

## Flujo principal

1. Definir Dockerfile de la aplicación Next.js.
2. Definir servicios `app`, `db` y `cloudflared` en Docker Compose con redes y salud.
3. Configurar volumen persistente de PostgreSQL y variables de entorno de producción.
4. Ejecutar migraciones y seed al iniciar la base.
5. Levantar el entorno y verificar acceso HTTPS a través del túnel.

## Flujos alternos / errores

- Si la base no está sana, la aplicación espera o reintenta según `depends_on`/healthcheck.
- Si faltan secretos o credenciales del túnel, el servicio correspondiente no inicia y muestra el error.
- Si el túnel no está configurado, el sistema sigue siendo accesible en local.

## Criterios de aceptación

- [x] Dado Docker Compose configurado, cuando se ejecuta `docker compose up`, entonces inician la aplicación y PostgreSQL correctamente.
- [x] Dado el entorno levantado, cuando se accede desde un navegador a la URL del túnel, entonces la aplicación responde por HTTPS.
- [x] Dado un reinicio de los contenedores, cuando se consulta la base, entonces los datos persisten en el volumen.
- [x] Dado el repositorio, cuando se revisan sus archivos, entonces no contiene contraseñas ni tokens reales.

## Notas / riesgos / decisiones pendientes

- La publicación depende de una cuenta y dominio de Cloudflare configurados.
- Se aplica el plan de respaldo y mantenimiento documentado en `Mantenimiento y respaldo.md`.
- `DATABASE_URL` no se escribe en el `.env` para Docker Compose: `POSTGRES_PASSWORD` se guarda en claro y el entrypoint de los contenedores (`docker/entrypoint.sh` + `scripts/construir-database-url.mjs`) construye la URL con percent-encoding a partir de `POSTGRES_USER`, `POSTGRES_PASSWORD`, `POSTGRES_DB`, `POSTGRES_HOST` y `POSTGRES_PORT`. Así contraseñas generadas con `openssl rand -base64 24` (que incluyen `+`, `/`, `=`) no rompen la conexión. Una `DATABASE_URL` escrita a mano (desarrollo local) debe ir percent-encoded y se valida al arrancar.
