---
tipo: historia-de-usuario
id: US-002
epica: "E01 — Habilitadores técnicos"
rol: Equipo de desarrollo
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "Es la base de datos de la que dependen todos los módulos; sin esquema, migraciones y datos mínimos no hay persistencia."
estimacion: 5
dependencias: [US-001]
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-002 — Crear esquema, migraciones y seed inicial

**Historia:** Como **Equipo de desarrollo**, quiero **inicializar PostgreSQL con las 17 tablas del modelo, migraciones gestionadas con Drizzle ORM y datos semilla mínimos** para **operar y probar los módulos sobre el esquema definitivo desde el Sprint 0**.

## Precondiciones

- US-001 completada.
- Instancia de PostgreSQL accesible y variable `DATABASE_URL` configurada.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `roles`, `users`, `users_roles`, `locations`, `external_museums`, `artworks`, `exhibitions`, `ticket_types`, `guides`, `schedules`, `languages`, `tours`, `tickets`, `exhibitions_artworks`, `guides_languages`, `loan_agreements` y `loan_items`.
- **Estados o campos clave:** catálogo fijo de roles (`operator`, `curator`, `inventory_manager`, `guide`); `users.is_active`; `ticket_types.discount_percentage`; `languages.tag`.
- **Reglas/invariantes:** todas las PK, FK, restricciones `CHECK`, `UNIQUE` e índices de `database/schema.sql`; contraseñas solo con hash argon2; el seed debe ser idempotente.

## Flujo principal

1. Traducir las 17 tablas de `database/schema.sql` al esquema tipado de Drizzle ORM.
2. Generar y aplicar la migración inicial sobre una base vacía.
3. Cargar el catálogo de los cuatro roles.
4. Cargar los tipos de entrada por defecto (General, Estudiante y Tercera edad) y los idiomas iniciales.
5. Crear el usuario inicial activo con contraseña hasheada con argon2 y roles de prueba definidos por variable de entorno.
6. Verificar conteos, restricciones e integridad del esquema.

## Flujos alternos / errores

- Si una migración falla, revertir y reportar el error sin dejar la base en estado parcial.
- Si el seed se ejecuta más de una vez, no debe duplicar roles, catálogos ni usuarios.
- Si faltan variables de entorno, abortar con mensaje claro.

## Criterios de aceptación

- [x] Dado una base vacía, cuando se ejecuta la migración y el seed, entonces se crean las 17 tablas con sus restricciones e índices.
- [x] Dado el seed ejecutado dos veces, cuando se consultan los catálogos, entonces no existen duplicados.
- [x] Dado el usuario inicial, cuando se revisa `password_hash`, entonces no se almacena la contraseña en texto plano.
- [x] Dado un intento de insertar valores fuera de un `CHECK` o violar una FK, cuando se ejecuta la operación, entonces PostgreSQL la rechaza.

## Notas / riesgos / decisiones pendientes

- Los porcentajes iniciales de los tipos de entrada y el usuario inicial se confirman en el Sprint 0; los valores pueden parametrizarse por variables de entorno.
- Ampliación posterior (Sprint 2): el seed incorpora además un catálogo demo determinista y no destructivo (8 ubicaciones, 3 museos externos, 30 obras, 6 exposiciones y sus asociaciones) generado en `database/seed-demo-data.ts` y sembrado mediante `database/seed-catalogo.ts`; las fechas de las exposiciones temporales son relativas al día de ejecución.
- No existe caso de uso de gestión de usuarios; los usuarios internos se provisionan por seed o administración de base de datos.
