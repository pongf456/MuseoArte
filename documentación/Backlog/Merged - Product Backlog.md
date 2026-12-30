

# Product Backlog — MuseoArte

Backlog del sistema de gestión para museos y galerías de arte **MuseoArte**, construido a partir de los casos de uso del modelado del sistema (`U01`–`U55`), el diseño de la base de datos, el diseño de interfaces y el stack tecnológico definidos en las fases 2, 3 y 4.

## Convenciones

- **Historias:** una nota por historia en esta carpeta, con nombre `US-XXX Título.md`, usando la plantilla `templates/Historia de usuario.md`.
- **Trazabilidad:** cada historia referencia los casos de uso (`casos_de_uso`) que cubre; la matriz al final garantiza la cobertura de los 55 casos de uso.
- **Prioridad (MoSCoW):**
  - **Must:** imprescindible para el funcionamiento mínimo del sistema.
  - **Should:** importante, pero no bloquea el flujo principal.
  - **Could:** deseable; no se incluye actualmente como Must.
- **Estimación:** story points Fibonacci (`1`, `2`, `3`, `5`, `8`, `13`).
- **Estado:** todas las historias inician en `Backlog`.
- **Sprint:** vacío hasta la planificación del sprint.
- **Dependencias:** IDs `US-XXX` de historias que deben completarse antes o cuyo resultado se necesita.
- **Fecha de creación:** `2026-12-29`.

## Épicas

| Épica | Nombre | Historias | Puntos |
|---|---|---|---:|
| E01 | Habilitadores técnicos | US-001 a US-007 | 25 |
| E02 | Identidad y acceso | US-008 a US-009 | 6 |
| E03 | Portal público | US-010 a US-012 | 8 |
| E04 | Compra y reserva en línea | US-013 a US-016 | 22 |
| E05 | Taquilla y operación de visitas | US-017 a US-022 | 32 |
| E06 | Catálogo del museo | US-023 a US-026 | 16 |
| E07 | Convenios temporales | US-027 a US-033 | 27 |
| E08 | Inventario de obras | US-034 a US-038 | 17 |
| E09 | Portal del guía | US-039 a US-042 | 13 |
| | **Total** | **42 historias** | **166** |

## Historias de usuario

| ID                                                                  | Historia                                         | Épica | Rol                                                                    | Casos de uso                           | Prioridad | Est. | Dependencias                                           |
| ------------------------------------------------------------------- | ------------------------------------------------ | ----- | ---------------------------------------------------------------------- | -------------------------------------- | --------: | ---: | ------------------------------------------------------ |
| [[US-001 Configurar proyecto base\|US-001]]                         | Configurar proyecto base                         | E01   | Equipo de desarrollo                                                   | —                                      |      Must |    3 | —                                                      |
| [[US-002 Crear esquema migraciones y seed inicial\|US-002]]         | Crear esquema, migraciones y seed inicial        | E01   | Equipo de desarrollo                                                   | —                                      |      Must |    5 | US-001                                                 |
| [[US-003 Configurar Docker Compose y publicacion\|US-003]]          | Configurar Docker Compose y publicación          | E01   | Equipo de desarrollo                                                   | —                                      |    Should |    3 | US-001, US-002                                         |
| [[US-004 Definir tokens visuales y componentes base\|US-004]]       | Definir tokens visuales y componentes base       | E01   | Equipo de desarrollo                                                   | —                                      |      Must |    3 | US-001                                                 |
| [[US-005 Construir layout y panel inicial del backoffice\|US-005]]  | Construir layout y panel inicial del backoffice  | E01   | Usuario del sistema                                                    | —                                      |      Must |    3 | US-004                                                 |
| [[US-006 Implementar pasarela de pago simulada\|US-006]]            | Implementar pasarela de pago simulada            | E01   | Equipo de desarrollo                                                   | —                                      |      Must |    3 | US-001                                                 |
| [[US-007 Generar y verificar serial firmado y codigo QR\|US-007]]   | Generar y verificar serial firmado y código QR   | E01   | Sistema                                                                | —                                      |      Must |    5 | US-002                                                 |
| [[US-008 Iniciar sesion\|US-008]]                                   | Iniciar sesión                                   | E02   | Usuario del sistema (Operador, Curador, Encargado de inventario, Guía) | U01                                    |      Must |    3 | US-002, US-004, US-005                                 |
| [[US-009 Cerrar sesion y autorizacion por rol\|US-009]]             | Cerrar sesión y autorización por rol             | E02   | Usuario del sistema                                                    | U01                                    |      Must |    3 | US-008                                                 |
| [[US-010 Consultar inicio e informacion del museo\|US-010]]         | Consultar inicio e información del museo         | E03   | Visitante                                                              | — (UI-P01)                             |    Should |    2 | US-002, US-004                                         |
| [[US-011 Consultar catalogo de exposiciones\|US-011]]               | Consultar catálogo de exposiciones               | E03   | Visitante                                                              | — (UI-P02)                             |      Must |    3 | US-002, US-004                                         |
| [[US-012 Consultar detalle de exposicion\|US-012]]                  | Consultar detalle de exposición                  | E03   | Visitante                                                              | — (UI-P03)                             |      Must |    3 | US-011                                                 |
| [[US-013 Comprar entrada en linea\|US-013]]                         | Comprar entrada en línea                         | E04   | Visitante                                                              | U02, U45, U46, U47, U48, U49           |      Must |    8 | US-006, US-007, US-011, US-012                         |
| [[US-014 Reservar visita guiada en linea\|US-014]]                  | Reservar visita guiada en línea                  | E04   | Visitante                                                              | U03, U46, U47, U48, U49, U50, U51      |      Must |    8 | US-006, US-007, US-012, US-020, US-021, US-022, US-042 |
| [[US-015 Consultar reserva o boleto\|US-015]]                       | Consultar reserva o boleto                       | E04   | Visitante / Operador                                                   | U52                                    |      Must |    3 | US-007, US-013, US-014                                 |
| [[US-016 Cancelar reserva de visita guiada\|US-016]]                | Cancelar reserva de visita guiada                | E04   | Visitante / Operador                                                   | U04, U51, U52                          |    Should |    3 | US-014, US-015                                         |
| [[US-017 Vender entrada en taquilla\|US-017]]                       | Vender entrada en taquilla                       | E05   | Operador                                                               | U05, U45, U46, U47, U48, U49           |      Must |    8 | US-006, US-007, US-008, US-012, US-013                 |
| [[US-018 Registrar reserva de visita guiada en taquilla\|US-018]]   | Registrar reserva de visita guiada en taquilla   | E05   | Operador                                                               | U06, U46, U47, U48, U49, U50, U51, U52 |      Must |    8 | US-006, US-007, US-008, US-014                         |
| [[US-019 Validar ticket\|US-019]]                                   | Validar ticket                                   | E05   | Operador                                                               | U49                                    |      Must |    3 | US-007, US-008, US-013, US-017                         |
| [[US-020 Gestionar guias\|US-020]]                                  | Gestionar guías                                  | E05   | Operador                                                               | U08, U53, U55                          |      Must |    5 | US-002, US-008                                         |
| [[US-021 Gestionar horarios\|US-021]]                               | Gestionar horarios                               | E05   | Operador                                                               | U09, U54                               |      Must |    3 | US-008                                                 |
| [[US-022 Programar visita guiada y notificar al guia\|US-022]]      | Programar visita guiada y notificar al guía      | E05   | Operador                                                               | U07, U51, U53, U54                     |      Must |    5 | US-008, US-020, US-021                                 |
| [[US-023 Gestionar museos externos\|US-023]]                        | Gestionar museos externos                        | E06   | Curador                                                                | U10, U14, U15, U16, U17                |      Must |    3 | US-008                                                 |
| [[US-024 Gestionar ubicaciones\|US-024]]                            | Gestionar ubicaciones                            | E06   | Curador                                                                | U11, U18, U19, U20, U21                |      Must |    3 | US-008                                                 |
| [[US-025 Gestionar exposiciones\|US-025]]                           | Gestionar exposiciones                           | E06   | Curador                                                                | U12, U22, U23, U24, U25                |      Must |    5 | US-008                                                 |
| [[US-026 Asignar obras a exposicion\|US-026]]                       | Asignar obras a exposición                       | E06   | Curador                                                                | U33, U23, U35                          |      Must |    5 | US-025, US-035                                         |
| [[US-027 Solicitar prestamo de obras\|US-027]]                      | Solicitar préstamo de obras                      | E07   | Curador                                                                | U13, U26, U15, U23, U35                |      Must |    5 | US-023, US-025, US-035                                 |
| [[US-028 Registrar respuesta de solicitud de prestamo\|US-028]]     | Registrar respuesta de solicitud de préstamo     | E07   | Curador                                                                | U13, U27                               |      Must |    3 | US-027                                                 |
| [[US-029 Formalizar convenio temporal\|US-029]]                     | Formalizar convenio temporal                     | E07   | Curador                                                                | U13, U28                               |      Must |    3 | US-028                                                 |
| [[US-030 Registrar recepcion de obras prestadas\|US-030]]           | Registrar recepción de obras prestadas           | E07   | Curador                                                                | U13, U29                               |      Must |    5 | US-029, US-034, US-035                                 |
| [[US-031 Registrar devolucion de obras prestadas\|US-031]]          | Registrar devolución de obras prestadas          | E07   | Curador                                                                | U13, U30                               |      Must |    5 | US-030                                                 |
| [[US-032 Cerrar convenio temporal\|US-032]]                         | Cerrar convenio temporal                         | E07   | Curador                                                                | U13, U31                               |      Must |    3 | US-031                                                 |
| [[US-033 Consultar convenios temporales\|US-033]]                   | Consultar convenios temporales                   | E07   | Curador                                                                | U13, U32                               |      Must |    3 | US-027                                                 |
| [[US-034 Registrar obra en inventario y obras en transito\|US-034]] | Registrar obra en inventario y obras en tránsito | E08   | Encargado de inventario                                                | U34, U19                               |      Must |    5 | US-002, US-008, US-023, US-024                         |
| [[US-035 Consultar obras\|US-035]]                                  | Consultar obras                                  | E08   | Curador / Encargado de inventario                                      | U35                                    |      Must |    3 | US-008, US-034                                         |
| [[US-036 Actualizar obra\|US-036]]                                  | Actualizar obra                                  | E08   | Encargado de inventario                                                | U36                                    |      Must |    3 | US-035                                                 |
| [[US-037 Eliminar obra\|US-037]]                                    | Eliminar obra                                    | E08   | Encargado de inventario                                                | U37                                    |    Should |    3 | US-035                                                 |
| [[US-038 Reubicar obras en transito\|US-038]]                       | Reubicar obras en tránsito                       | E08   | Encargado de inventario                                                | U38, U19                               |      Must |    3 | US-024, US-034, US-035                                 |
| [[US-039 Consultar visitas asignadas\|US-039]]                      | Consultar visitas asignadas                      | E09   | Guía                                                                   | U39                                    |      Must |    3 | US-008, US-022, US-042                                 |
| [[US-040 Gestionar idiomas de trabajo\|US-040]]                     | Gestionar idiomas de trabajo                     | E09   | Guía                                                                   | U40, U41, U42                          |    Should |    3 | US-002, US-008                                         |
| [[US-041 Consultar bloques de trabajo\|US-041]]                     | Consultar bloques de trabajo                     | E09   | Guía                                                                   | U43                                    |    Should |    2 | US-008, US-021                                         |
| [[US-042 Seleccionar bloques de trabajo\|US-042]]                   | Seleccionar bloques de trabajo                   | E09   | Guía                                                                   | U44                                    |      Must |    5 | US-008, US-020, US-021                                 |

## Matriz de trazabilidad de casos de uso

Cobertura verificada: **55/55 casos de uso** (`U01`–`U55`).

| Caso de uso | Nombre | Actor(es) | Historia(s) |
|---|---|---|---|
| U01 | Iniciar sesión | Usuario | US-008, US-009 |
| U02 | Comprar entrada | Visitante | US-013 |
| U03 | Reservar visita guiada | Visitante | US-014 |
| U04 | Cancelar reserva de visita guiada | Visitante / Operador | US-016 |
| U05 | Vender entrada en taquilla | Operador | US-017 |
| U06 | Registrar reserva de visita guiada | Operador | US-018 |
| U07 | Programar visita guiada | Operador | US-022 |
| U08 | Registrar guía | Operador | US-020 |
| U09 | Registrar horario | Operador | US-021 |
| U10 | Gestionar museos externos | Curador | US-023 (U14–U17) |
| U11 | Gestionar ubicaciones | Curador | US-024 (U18–U21) |
| U12 | Gestionar exposiciones | Curador | US-025 (U22–U25) |
| U13 | Gestionar convenios temporales | Curador | US-027 a US-033 (U26–U32) |
| U14 | Registrar museo externo | Curador | US-023 |
| U15 | Consultar museos externos | Curador | US-023, US-027 |
| U16 | Actualizar museo externo | Curador | US-023 |
| U17 | Eliminar museo externo | Curador | US-023 |
| U18 | Registrar ubicación | Curador | US-024 |
| U19 | Consultar ubicaciones | Curador / Encargado | US-024, US-034, US-038 |
| U20 | Actualizar ubicación | Curador | US-024 |
| U21 | Eliminar ubicación | Curador | US-024 |
| U22 | Registrar exposición | Curador | US-025 |
| U23 | Consultar exposiciones | Curador | US-025, US-026, US-027 |
| U24 | Actualizar exposición | Curador | US-025 |
| U25 | Cancelar exposición | Curador | US-025 |
| U26 | Solicitar préstamo de obras | Curador | US-027 |
| U27 | Registrar respuesta de solicitud de préstamo | Curador | US-028 |
| U28 | Formalizar convenio temporal | Curador | US-029 |
| U29 | Registrar recepción de obras prestadas | Curador | US-030 |
| U30 | Registrar devolución de obras prestadas | Curador | US-031 |
| U31 | Cerrar convenio temporal | Curador | US-032 |
| U32 | Consultar convenios temporales | Curador | US-033 |
| U33 | Asignar obras a exposición | Curador | US-026 |
| U34 | Registrar obras en tránsito | Encargado de inventario | US-034 |
| U35 | Consultar obras | Curador / Encargado | US-035 (incluido en US-026, US-027) |
| U36 | Actualizar obra | Encargado de inventario | US-036 |
| U37 | Eliminar obra | Encargado de inventario | US-037 |
| U38 | Reubicar obras en tránsito | Encargado de inventario | US-038 |
| U39 | Consultar visitas asignadas | Guía | US-039 |
| U40 | Consultar idiomas de trabajo | Guía | US-040 |
| U41 | Añadir idioma de trabajo | Guía | US-040 |
| U42 | Eliminar idioma de trabajo | Guía | US-040 |
| U43 | Consultar bloques de trabajo | Guía | US-041 |
| U44 | Seleccionar bloques de trabajo | Guía | US-042 |
| U45 | Verificar disponibilidad de exposición | Visitante / Operador | US-013, US-017 |
| U46 | Seleccionar tipo de entrada | Visitante / Operador | US-013, US-014, US-017, US-018 |
| U47 | Registrar datos del visitante | Visitante / Operador | US-013, US-014, US-017, US-018 |
| U48 | Validar pago | Visitante / Operador | US-013, US-014, US-017, US-018 (apoyado por US-006) |
| U49 | Validar ticket | Visitante / Operador | US-013, US-014, US-017, US-018, US-019 |
| U50 | Verificar disponibilidad de visita guiada | Visitante / Operador | US-014, US-018 |
| U51 | Notificar al guía | Sistema / Operador | US-014, US-016, US-018, US-022 |
| U52 | Consultar reserva | Visitante / Operador | US-015, US-016, US-018 |
| U53 | Consultar guías | Operador | US-020, US-022 |
| U54 | Consultar horarios | Operador | US-021, US-022 |
| U55 | Asignar idiomas al guía | Operador | US-020 |

## Decisiones y riesgos pendientes

- **Gestión de usuarios:** no existe caso de uso para crear o administrar `users`; los usuarios internos se provisionan por seed o administración de base de datos.
- **Cancelación de reservas (U04):** `tickets` no tiene estado/fecha de cancelación; definir si se elimina la fila o se amplía el esquema, y la política de reembolso.
- **Cancelación de exposiciones (U25):** `exhibitions` no tiene estado «cancelada»; se modela como eliminación bloqueada por FK `RESTRICT` de `tickets` y `loan_agreements`.
- **Notificación al guía (U51):** no existe tabla de notificaciones ni servicio de correo en el stack; se asume visibilidad en «Mis visitas». Definir si se requiere correo externo.
- **Validación de ticket (U49):** `tickets` no tiene campo de estado de validación; la validación verifica autenticidad y coincidencia. Si se requiere marcar como usado, ampliar esquema.
- **Serial firmado y QR:** secreto `TICKET_SIGNING_SECRET`; su rotación invalida QR previos. Los boletos no deben editarse tras emitirse.
- **Verificación de obras prestadas:** el estado `verified` de `loan_items` no tiene caso de uso propio; se incluye en la recepción (US-030).
- **Historial de ubicaciones:** solo se guarda la ubicación actual de la obra; no hay trazabilidad de movimientos.
- **Horarios duplicados:** `schedules` no tiene restricción única de día/hora; decidir si se valida en aplicación.
- **Eliminación de idioma del guía:** no se valida impacto en tours/reservas existentes.





# US-001 — Configurar proyecto base

**Historia:** Como **Equipo de desarrollo**, quiero **disponer de la base del proyecto Next.js con TypeScript, pnpm, Tailwind CSS, shadcn/ui y Vitest** para **construir los módulos del sistema con una base técnica consistente y verificable**.

## Precondiciones

- El repositorio existe y se tienen versiones compatibles de Node.js y pnpm.
- Se conoce la estructura modular definida en el modelado del sistema: `identidad`, `catálogo`, `inventario`, `convenios`, `guías` y `ventas`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; configuración del proyecto (`package.json`, `next.config`, `tsconfig.json`, Tailwind, `components.json` y Vitest).
- **Estados o campos clave:** No aplica.
- **Reglas/invariantes:** TypeScript en modo estricto; estructura modular alineada con la arquitectura hexagonal; sin secretos versionados; versiones fijadas en `pnpm-lock`.

## Flujo principal

1. Inicializar la aplicación Next.js con App Router y TypeScript usando pnpm.
2. Configurar Tailwind CSS, shadcn/ui y la resolución de rutas (`@/`).
3. Configurar Vitest con soporte para TypeScript y componentes React.
4. Crear la estructura base de módulos `identidad`, `catálogo`, `inventario`, `convenios`, `guías` y `ventas`.
5. Definir scripts `dev`, `build`, `start`, `test` y `lint` en `package.json`.
6. Verificar que la aplicación compile, arranque y ejecute una prueba de ejemplo.

## Flujos alternos / errores

- Si la instalación de dependencias falla, mostrar el error y no continuar con la configuración.
- Si el build falla por incompatibilidad de versiones, ajustar las versiones y documentar el cambio.
- Si se detecta un archivo de entorno versionado, eliminarlo y añadirlo a `.gitignore`.

## Criterios de aceptación

- [ ] Dado un clon limpio del repositorio, cuando se ejecuta `pnpm install` y `pnpm build`, entonces la aplicación compila sin errores.
- [ ] Dado el proyecto configurado, cuando se ejecuta `pnpm test`, entonces Vitest se inicia y ejecuta las pruebas existentes.
- [ ] Dado el código fuente, cuando se revisa la estructura, entonces existen los seis módulos definidos en la arquitectura.
- [ ] Dado el repositorio, cuando se revisa el control de versiones, entonces no se incluyen secretos ni credenciales.

## Notas / riesgos / decisiones pendientes

- Las versiones concretas se fijan al inicializar el proyecto mediante `pnpm-lock`; no se documentan en el stack.
- No se utilizará Playwright; la validación de flujos completos se hará manualmente.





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

- [ ] Dado una base vacía, cuando se ejecuta la migración y el seed, entonces se crean las 17 tablas con sus restricciones e índices.
- [ ] Dado el seed ejecutado dos veces, cuando se consultan los catálogos, entonces no existen duplicados.
- [ ] Dado el usuario inicial, cuando se revisa `password_hash`, entonces no se almacena la contraseña en texto plano.
- [ ] Dado un intento de insertar valores fuera de un `CHECK` o violar una FK, cuando se ejecuta la operación, entonces PostgreSQL la rechaza.

## Notas / riesgos / decisiones pendientes

- Los porcentajes iniciales de los tipos de entrada y el usuario inicial se confirman en el Sprint 0; los valores pueden parametrizarse por variables de entorno.
- No existe caso de uso de gestión de usuarios; los usuarios internos se provisionan por seed o administración de base de datos.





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

- [ ] Dado Docker Compose configurado, cuando se ejecuta `docker compose up`, entonces inician la aplicación y PostgreSQL correctamente.
- [ ] Dado el entorno levantado, cuando se accede desde un navegador a la URL del túnel, entonces la aplicación responde por HTTPS.
- [ ] Dado un reinicio de los contenedores, cuando se consulta la base, entonces los datos persisten en el volumen.
- [ ] Dado el repositorio, cuando se revisan sus archivos, entonces no contiene contraseñas ni tokens reales.

## Notas / riesgos / decisiones pendientes

- La publicación depende de una cuenta y dominio de Cloudflare configurados.
- Se aplica el plan de respaldo y mantenimiento documentado en `Mantenimiento y respaldo.md`.





# US-004 — Definir tokens visuales y componentes base

**Historia:** Como **Equipo de desarrollo**, quiero **configurar la paleta, tipografías y componentes atómicos de shadcn/ui** para **garantizar consistencia visual, accesibilidad y reutilización en todo el sistema**.

## Precondiciones

- US-001 completada.
- Documento `Diseño de las interfaces de usuario.md` como referencia de identidad visual y catálogo de componentes.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; tokens CSS, configuración de Tailwind, componentes de `components/ui`.
- **Estados o campos clave:** tokens `background`, `foreground`, `card`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `ring`.
- **Reglas/invariantes:** contraste mínimo AA; estados comunicados con texto y color; foco visible; idioma de interfaz en español.

## Flujo principal

1. Definir los tokens de color de la paleta de MuseoArte en el tema de shadcn/ui.
2. Cargar Cormorant Garamond e Inter mediante `next/font` con sus respaldos.
3. Instalar y configurar los componentes atómicos base: `Button`, `Input`, `Label`, `Badge`, `Checkbox`, `Select`, `Separator`, `Skeleton`, entre otros.
4. Implementar moléculas base: campo de formulario, barra de búsqueda, selector de fecha y paginación.
5. Documentar variantes y estados de los componentes.

## Flujos alternos / errores

- Si una fuente falla al cargar, aplicar la fuente de respaldo definida.
- Si un componente no cumple navegación por teclado o contraste, corregir su variante antes de usarlo.

## Criterios de aceptación

- [ ] Dado el tema configurado, cuando se revisan los tokens, entonces coinciden con la paleta y tipografías del diseño de interfaces.
- [ ] Dado un formulario base, cuando se navega con teclado, entonces todos los campos y botones son alcanzables con foco visible.
- [ ] Dado un estado de error o éxito, cuando se muestra en pantalla, entonces se comunica con texto y color, no solo con color.
- [ ] Dado un componente atómico, cuando se usa en una página, entonces respeta los tokens definidos sin estilos ad hoc.

## Notas / riesgos / decisiones pendientes

- El tema oscuro no se implementa inicialmente; la estructura de tokens debe permitir añadirlo después.
- Se sigue el enfoque de Atomic Design y la librería shadcn/ui definidos en la fase 4.





# US-005 — Construir layout y panel inicial del backoffice

**Historia:** Como **Usuario del sistema**, quiero **un layout común del backoffice con menú lateral y un panel inicial con accesos por rol** para **navegar a las secciones permitidas de forma clara y consistente**.

## Precondiciones

- US-004 completada.
- Mapa de navegación por rol definido en `Diseño de las interfaces de usuario.md`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; rutas y componentes de layout (`/admin/*`), configuración de navegación por rol.
- **Estados o campos clave:** rol del usuario en sesión; secciones visibles según rol.
- **Reglas/invariantes:** el menú solo muestra secciones permitidas al rol; rutas inexistentes muestran página no encontrada; layout adaptable a móvil, tableta y escritorio.

## Flujo principal

1. Crear la plantilla del backoffice con encabezado, menú lateral y área de contenido.
2. Definir el mapa de secciones por rol (Operador, Curador, Encargado de inventario y Guía).
3. Crear la página `/admin` con tarjetas o accesos directos propios de cada rol.
4. Renderizar el menú lateral filtrando por los roles de la sesión.
5. Añadir estados de carga y manejo de rutas no encontradas.

## Flujos alternos / errores

- Si la sesión no tiene roles reconocidos, mostrar solo el panel básico y un aviso.
- Si la pantalla es pequeña, el menú debe poder abrirse/cerrarse sin ocultar el contenido.

## Criterios de aceptación

- [ ] Dado un usuario con rol Operador, cuando entra al backoffice, entonces ve las secciones Panel, Taquilla, Reservas, Guías, Horarios y Visitas guiadas.
- [ ] Dado un usuario con rol Curador, cuando entra al backoffice, entonces ve Panel, Museos externos, Ubicaciones, Exposiciones y Convenios.
- [ ] Dado un usuario con rol Encargado de inventario, cuando entra al backoffice, entonces ve Panel, Obras y Ubicaciones (consulta).
- [ ] Dado un usuario con rol Guía, cuando entra al backoffice, entonces ve Panel, Mis visitas, Mis idiomas y Mi horario.
- [ ] Dado el backoffice en móvil, cuando se navega por el menú, entonces la navegación sigue siendo usable.

## Notas / riesgos / decisiones pendientes

- La integración real con la sesión y la autorización de rutas se completa en US-008 y US-009.
- La pantalla UI-A02 (Panel inicial) se apoya en esta historia.





# US-006 — Implementar pasarela de pago simulada

**Historia:** Como **Equipo de desarrollo**, quiero **implementar el puerto de pagos con un adaptador simulador que apruebe o rechace cobros** para **completar los flujos de compra y reserva sin conectar con un proveedor externo ni usar datos bancarios reales**.

## Precondiciones

- US-001 completada.
- Puerto `PasarelaPago` y DTO `SolicitudCobro`/`ResultadoPago` definidos en el modelado del sistema.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; puerto `PasarelaPago`, adaptador simulador, DTO de solicitud y resultado.
- **Estados o campos clave:** resultado `approved` o `rejected`; identificador de transacción simulado; monto.
- **Reglas/invariantes:** no se solicitan ni almacenan datos de tarjeta; no hay llamadas a pasarelas externas; un rechazo no persiste el boleto; no se modelan reintentos, timeouts ni idempotencia.

## Flujo principal

1. Definir la interfaz del puerto `PasarelaPago` con el método de cobro y reembolso.
2. Implementar el adaptador simulador que reciba una `SolicitudCobro` y devuelva `ResultadoPago`.
3. Permitir determinar el resultado aprobado o rechazado desde la interfaz o un parámetro de prueba.
4. Devolver un identificador de transacción simulado cuando el pago es aprobado.
5. Implementar el reembolso simulado para la compensación cuando falla la persistencia tras un cobro aprobado.

## Flujos alternos / errores

- Si el pago se rechaza, devolver `rejected` con motivo claro y no guardar el boleto.
- Si ocurre un fallo de persistencia después de un cobro aprobado, invocar el reembolso simulado y devolver error de compensación.
- Si el monto es negativo, rechazar la solicitud con error de validación.

## Criterios de aceptación

- [ ] Dado un pago simulado marcado como aprobado, cuando se procesa, entonces devuelve `approved` con identificador de transacción simulado.
- [ ] Dado un pago simulado marcado como rechazado, cuando se procesa, entonces devuelve `rejected` y no se crea ningún boleto.
- [ ] Dado un cobro aprobado seguido de fallo al guardar, cuando se ejecuta la compensación, entonces se solicita el reembolso simulado y se informa el error.
- [ ] Dada la implementación del adaptador, cuando se inspecciona el código, entonces no existe conexión real a proveedores de pago ni solicitud de datos bancarios.

## Notas / riesgos / decisiones pendientes

- Mecanismo concreto para forzar aprobación/rechazo en pruebas (botón o patrón de monto): a definir al implementar.
- La pasarela concreta de producción queda fuera de alcance por decisión del stack.





# US-007 — Generar y verificar serial firmado y código QR

**Historia:** Como **Sistema**, quiero **generar un serial firmado por la aplicación a partir de los metadatos del boleto y su código QR, y verificar su firma al validarlo** para **garantizar autenticidad e integridad del boleto sin exponer los datos personales en el QR**.

## Precondiciones

- US-002 completada.
- Secreto de firma disponible en variable de entorno (`TICKET_SIGNING_SECRET`).

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`; utilidades de firma y generación de QR.
- **Estados o campos clave:** metadatos firmados: `id`, `names`, `surnames`, `exhibition_id`, `ticket_type_id`, `tour_id`, `visit_date`, `purchased_at`; serial y firma HMAC-SHA256.
- **Reglas/invariantes:** serial determinístico y regenerable desde la fila de `tickets`; el QR contiene exactamente el serial; el QR no expone los metadatos en texto legible; la firma se compara en tiempo constante; sin cambios de esquema.

## Flujo principal

1. Al emitir un boleto, construir la representación canónica de sus metadatos.
2. Calcular HMAC-SHA256 con el secreto de la aplicación.
3. Formar el serial con el `id` del boleto y la firma (por ejemplo `MA-{id}-{firmaBase64Url}`).
4. Generar el código QR cuyo contenido es exactamente el serial.
5. Al recibir un serial, separar el identificador, recuperar el boleto de `tickets`, recalcular la firma y compararla en tiempo constante.
6. Devolver el boleto y sus metadatos si la firma es válida; rechazar en caso contrario.

## Flujos alternos / errores

- Si falta el secreto de firma, el sistema no debe iniciar y debe registrar el error.
- Si el serial tiene formato inválido, la firma no coincide o el boleto no existe, devolver resultado inválido.
- Si los datos del boleto fueron alterados en la base, la firma recalculada no coincidirá y la validación fallará.

## Criterios de aceptación

- [ ] Dado un boleto emitido, cuando se genera dos veces su serial, entonces el valor es idéntico en ambos casos.
- [ ] Dado el código QR generado, cuando se decodifica, entonces su contenido es exactamente el serial del boleto.
- [ ] Dado un serial válido, cuando se verifica con el boleto correspondiente, entonces el sistema acepta la firma y devuelve los metadatos.
- [ ] Dado un serial con un solo carácter alterado, cuando se verifica, entonces el sistema lo rechaza.
- [ ] Dado el contenido del QR, cuando se inspecciona, entonces no contiene nombres, apellidos ni otros metadatos en texto legible.

## Notas / riesgos / decisiones pendientes

- La rotación del secreto invalida los QR emitidos previamente; se debe documentar el procedimiento de rotación.
- Como el serial es determinístico, cualquier cambio posterior en los metadatos del boleto invalida su serial; los boletos no deben editarse tras su emisión.
- Librerías propuestas: `qrcode` para generación y `@zxing/browser` para lectura en el backoffice.





# US-008 — Iniciar sesión

**Historia:** Como **Usuario del sistema**, quiero **iniciar sesión con mi correo y contraseña** para **acceder al backoffice con los permisos de mis roles**.

## Precondiciones

- US-002, US-004 y US-005 completadas.
- Existe al menos un usuario activo con roles asignados en `users_roles`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `users`, `roles`, `users_roles`.
- **Estados o campos clave:** `users.email` (único), `users.password_hash`, `users.is_active`, `users.last_login_at`; cookie de sesión con JWT firmado.
- **Reglas/invariantes:** correo único; contraseña verificada con argon2; usuario inactivo no inicia sesión; token firmado con `jose`, cookie `httpOnly`, `Secure` y `SameSite`; se actualiza `last_login_at`; mensaje de error genérico ante credenciales inválidas.

## Flujo principal

1. El usuario accede a `/admin/login` e ingresa correo y contraseña.
2. El sistema valida formato de los campos.
3. Busca el usuario por correo y verifica que esté activo.
4. Verifica la contraseña contra `password_hash` con argon2.
5. Obtiene los roles del usuario desde `users_roles` y `roles`.
6. Emite un JWT firmado con identidad y roles, lo guarda en cookie segura y actualiza `last_login_at`.
7. Redirige a `/admin`, donde el panel y el menú se muestran según los roles.

## Flujos alternos / errores

- Si el correo no existe o la contraseña no coincide, mostrar error genérico y no indicar cuál falló.
- Si el usuario está inactivo, rechazar el acceso con mensaje claro.
- Si faltan campos o el correo tiene formato inválido, mostrar validación junto al campo.
- Si el usuario autenticado no tiene roles, denegar acceso al backoffice.

## Criterios de aceptación

- [ ] Dado un usuario activo con credenciales válidas, cuando se autentica, entonces accede a `/admin` y ve el menú de sus roles.
- [ ] Dado un usuario con contraseña incorrecta o inexistente, cuando intenta ingresar, entonces recibe un error genérico sin revelar si el correo existe.
- [ ] Dado un usuario inactivo, cuando intenta ingresar, entonces el acceso es rechazado.
- [ ] Dado un inicio de sesión exitoso, cuando se inspecciona la cookie, entonces es `httpOnly`, `Secure` y `SameSite`, y contiene un JWT firmado.
- [ ] Dado un inicio de sesión exitoso, cuando se revisa `users.last_login_at`, entonces se actualizó con la fecha y hora actual.

## Notas / riesgos / decisiones pendientes

- No se implementa revocación de sesiones en servidor; el cierre de sesión se cubre en US-009.
- No existe caso de uso de recuperación de contraseña ni de autoregistro; los usuarios se aprovisionan por seed o administración de base de datos.
- La duración de la sesión se define al implementar (valor propuesto: 8 horas).





# US-009 — Cerrar sesión y autorización por rol

**Historia:** Como **Usuario del sistema**, quiero **cerrar sesión y que cada ruta y acción esté protegida según mi rol** para **evitar accesos no autorizados a funciones de otros roles**.

## Precondiciones

- US-008 completada.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `users`, `roles`, `users_roles`; claims del token y mapa de rutas/acciones por rol.
- **Estados o campos clave:** rol(es) del token; cookie de sesión.
- **Reglas/invariantes:** toda ruta `/admin/*` excepto `/admin/login` requiere sesión válida; las acciones de servidor verifican rol en cada petición, no solo la interfaz; un rol no puede invocar acciones de otro; el cierre de sesión elimina la cookie.

## Flujo principal

1. El usuario selecciona «Cerrar sesión».
2. El sistema elimina la cookie de sesión y redirige a `/admin/login`.
3. En cada petición protegida, el servidor verifica la firma y vigencia del JWT y extrae los roles.
4. El sistema comprueba que el rol requerido por la ruta o acción esté presente.
5. Si está autorizado, procesa la solicitud; si no, devuelve acceso denegado.
6. El menú lateral muestra solo las secciones permitidas al rol.

## Flujos alternos / errores

- Si no hay sesión o el token es inválido/expirado, redirigir a `/admin/login`.
- Si el usuario está autenticado pero no tiene el rol requerido, responder con acceso denegado (403) o redirección a una pantalla permitida.
- Si una acción se invoca directamente por URL o petición sin rol adecuado, debe rechazarse igualmente en el servidor.

## Criterios de aceptación

- [ ] Dado un usuario autenticado, cuando cierra sesión, entonces la cookie se elimina y es redirigido a `/admin/login`.
- [ ] Dado un visitante sin sesión, cuando intenta abrir cualquier ruta `/admin/*` protegida, entonces es redirigido al login.
- [ ] Dado un usuario con rol Operador, cuando intenta acceder a una ruta de Curador, entonces el acceso es denegado.
- [ ] Dado un rol que no corresponde a una acción de servidor, cuando se invoca directamente, entonces el servidor la rechaza.
- [ ] Dado un usuario autenticado, cuando navega por el backoffice, entonces solo ve las secciones de sus roles.

## Notas / riesgos / decisiones pendientes

- El cierre de sesión no invalida el token en servidor (sin lista de revocación); se apoya en expiración y eliminación de cookie.
- Los cambios de roles asignados surten efecto en la siguiente petición con token renovado o nuevo inicio de sesión.





# US-010 — Consultar inicio e información del museo

**Historia:** Como **Visitante**, quiero **ver la página de inicio con información del museo y exposiciones destacadas** para **conocer la oferta y acceder fácilmente al catálogo, compra de entradas y reserva de visitas**.

## Precondiciones

- US-002 y US-004 completadas.
- Existe información básica del museo configurable en la aplicación y exposiciones cargadas en `exhibitions`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`.
- **Estados o campos clave:** `title`, `type` (`permanent`/`temporary`), `start_date`, `end_date`, `ticket_price`.
- **Reglas/invariantes:** acceso público sin sesión (`/`); exposición temporal muestra fechas coherentes; precio de entrada mayor o igual a cero.

## Flujo principal

1. El visitante accede a `/`.
2. El sistema muestra la información institucional del museo.
3. El sistema consulta las exposiciones destacadas (por ejemplo, temporales vigentes o próximas) y las presenta en tarjetas.
4. Cada tarjeta enlaza al detalle de la exposición.
5. La página ofrece accesos a `/exposiciones`, `/entradas/comprar` y `/visitas-guiadas/reservar`.

## Flujos alternos / errores

- Si no hay exposiciones para destacar, mostrar un estado vacío con enlace al catálogo.
- Si falla la consulta de datos, mostrar un mensaje comprensible sin exponer detalles técnicos.

## Criterios de aceptación

- [ ] Dado un visitante sin sesión, cuando abre `/`, entonces ve la información del museo y las exposiciones destacadas sin necesidad de autenticarse.
- [ ] Dada una exposición destacada, cuando se selecciona su tarjeta, entonces navega a su detalle.
- [ ] Dado que no existen exposiciones cargadas, cuando se abre `/`, entonces se muestra un estado vacío claro.
- [ ] Dado el portal en móvil, cuando se visualiza la página, entonces el contenido es legible y navegable.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campo de «destacada» ni de publicación: el criterio de selección de destacadas debe definirse al implementar (por ejemplo, temporales vigentes/próximas).
- Corresponde a la pantalla UI-P01 del diseño de interfaces; no tiene caso de uso numerado en el diagrama.





# US-011 — Consultar catálogo de exposiciones

**Historia:** Como **Visitante**, quiero **consultar y filtrar el catálogo de exposiciones permanentes y temporales** para **encontrar una exposición de mi interés antes de comprar o reservar**.

## Precondiciones

- US-002 y US-004 completadas.
- Exposiciones cargadas en `exhibitions`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `exhibitions_artworks`, `artworks`.
- **Estados o campos clave:** `title`, `type`, `start_date`, `end_date`, `ticket_price`; cantidad de obras asociadas.
- **Reglas/invariantes:** las permanentes no muestran fechas; las temporales muestran inicio y fin con `end_date > start_date`; acceso público sin autenticación.

## Flujo principal

1. El visitante accede a `/exposiciones`.
2. El sistema lista las exposiciones con título, tipo, fechas cuando aplica y precio base.
3. El visitante puede buscar por título y filtrar por tipo (permanente/temporal).
4. El sistema actualiza el listado según los filtros.
5. Al seleccionar una exposición, el sistema navega a `/exposiciones/[id]`.

## Flujos alternos / errores

- Si no hay resultados para los filtros, mostrar estado vacío con opción de limpiar filtros.
- Si la carga falla, mostrar mensaje de error comprensible.
- Si no existen exposiciones, mostrar estado vacío con mensaje claro.

## Criterios de aceptación

- [ ] Dado el catálogo con exposiciones permanentes y temporales, cuando el visitante abre `/exposiciones`, entonces se listan ambos tipos con su información principal.
- [ ] Dado el catálogo, cuando el visitante filtra por tipo o busca por título, entonces solo ve las exposiciones que coinciden.
- [ ] Dada una exposición permanente, cuando se muestra en el catálogo, entonces no se muestran fechas de inicio ni fin.
- [ ] Dado un visitante sin sesión, cuando consulta el catálogo, entonces puede verlo y abrir el detalle sin autenticarse.

## Notas / riesgos / decisiones pendientes

- Corresponde a la pantalla UI-P02; no tiene caso de uso numerado en el diagrama de cliente.
- La paginación se aplica si el volumen de exposiciones lo requiere.





# US-012 — Consultar detalle de exposición

**Historia:** Como **Visitante**, quiero **ver el detalle de una exposición con sus obras, fechas y precio** para **decidir si compro una entrada o reservo una visita guiada**.

## Precondiciones

- US-011 completada.
- La exposición solicitada existe y tiene obras opcionalmente asociadas en `exhibitions_artworks`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `exhibitions_artworks`, `artworks`, `locations`.
- **Estados o campos clave:** `title`, `type`, `start_date`, `end_date`, `ticket_price`; de cada obra: `name`, `author`, `type`, `creation_year`, `artistic_movement`.
- **Reglas/invariantes:** si el `id` no existe, responder 404; una exposición permanente no muestra fechas; las obras mostradas son las asociadas en `exhibitions_artworks`; acceso público sin sesión.

## Flujo principal

1. El visitante selecciona una exposición desde el catálogo o escribe `/exposiciones/[id]`.
2. El sistema carga la exposición por `id`.
3. Si es temporal, muestra fecha de inicio y fin; si es permanente, indica su condición.
4. Muestra el precio base de la entrada y el listado de obras asociadas con sus datos artísticos.
5. Presenta acciones para comprar entrada o reservar visita guiada.

## Flujos alternos / errores

- Si la exposición no existe, mostrar página 404 con enlace al catálogo.
- Si no tiene obras asociadas, mostrar estado vacío en la sección de obras.
- Si falla la carga, mostrar mensaje de error comprensible.

## Criterios de aceptación

- [ ] Dada una exposición existente, cuando el visitante abre su detalle, entonces ve título, tipo, fechas (si es temporal), precio y obras asociadas.
- [ ] Dado un identificador inexistente, cuando se accede a `/exposiciones/[id]`, entonces se muestra una respuesta 404.
- [ ] Dada una exposición sin obras asociadas, cuando se abre su detalle, entonces se muestra un estado vacío en la sección de obras.
- [ ] Dado el detalle de una exposición, cuando el visitante elige comprar o reservar, entonces es dirigido al flujo correspondiente.

## Notas / riesgos / decisiones pendientes

- Corresponde a la pantalla UI-P03.
- Debe decidirse si la ubicación exacta (sala o bóveda) de cada obra se muestra al público; por defecto se propone mostrar solo datos artísticos y no la bóveda.





# US-013 — Comprar entrada en línea

**Historia:** Como **Visitante**, quiero **comprar una entrada en línea seleccionando exposición, fecha y tipo de entrada** para **asegurar mi acceso al museo y recibir un boleto con serial y código QR**.

## Precondiciones

- US-006, US-007, US-011 y US-012 completadas.
- Existe al menos una exposición vendible y tipos de entrada configurados en `ticket_types`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `ticket_types`, `tickets`.
- **Estados o campos clave:** `tickets.exhibition_id`, `ticket_type_id`, `tour_id` (nulo en esta compra), `names`, `surnames`, `unit_price`, `final_price`, `purchased_at`, `visit_date`; serial/QR del boleto.
- **Reglas/invariantes:** la exposición debe existir y ser vendible para la fecha de visita (temporal: dentro de `start_date`–`end_date`; permanente: siempre vigente); no existe cupo para exposiciones; `discount_percentage` entre 0 y 100; `unit_price` = `exhibitions.ticket_price`; `final_price` = precio con descuento, redondeado a 2 decimales, con `0 <= final_price <= unit_price`; nombres y apellidos obligatorios; cada boleto pertenece a un visitante.

## Flujo principal

1. El visitante entra a `/entradas/comprar` y elige una exposición disponible para la fecha de visita (U45).
2. Selecciona fecha de visita, tipo de entrada (U46) y cantidad.
3. Registra nombres y apellidos de cada visitante (U47).
4. El sistema muestra el resumen con precio unitario, descuento y precio final por boleto.
5. El visitante confirma y realiza el pago simulado (U48).
6. Si el pago se aprueba, el sistema persiste un boleto en `tickets` por visitante, con `tour_id` nulo y `visit_date`.
7. El sistema genera el serial firmado y el código QR de cada boleto y muestra la confirmación con comprobante (U49).
8. El visitante puede descargar o imprimir el comprobante con QR y serial.

## Flujos alternos / errores

- Si la exposición no existe o no está vigente para la fecha de visita, bloquear el avance con mensaje claro.
- Si falta nombre/apellido de un visitante o el tipo de entrada no existe, mostrar validación junto al campo.
- Si el pago se rechaza, no se guarda ningún boleto y se permite corregir/reintentar en el mismo paso.
- Si el pago fue aprobado pero falla la persistencia, solicitar el reembolso simulado por `PasarelaPago` y devolver error de compensación sin boleto emitido.
- Si el visitante vuelve a un paso anterior, conservar los datos ya ingresados.

## Criterios de aceptación

- [ ] Dada una exposición vendible y una fecha válida, cuando el visitante completa el asistente con pago aprobado, entonces se crean los boletos con `unit_price`, `final_price`, `tour_id` nulo y `visit_date` correctos.
- [ ] Dado un tipo de entrada con descuento, cuando se calcula el precio final, entonces se aplica el porcentaje y se cumple `0 <= final_price <= unit_price`.
- [ ] Dado un pago rechazado, cuando finaliza el intento, entonces no existe registro en `tickets` y se informa el rechazo.
- [ ] Dado un cobro aprobado con fallo posterior de persistencia, cuando ocurre el error, entonces se solicita reembolso simulado y no se emite boleto.
- [ ] Dada una exposición temporal fuera de su rango de fechas, cuando se intenta comprar para esa fecha, entonces la operación se rechaza.
- [ ] Dado un boleto emitido, cuando se muestra la confirmación, entonces aparecen su serial y su código QR descargable/imprimible.
- [ ] Dada una compra de N entradas, cuando se completa, entonces se emite un boleto con QR y serial por cada visitante.

## Notas / riesgos / decisiones pendientes

- El pago es simulado; no se procesan cobros reales ni se solicitan datos bancarios.
- La cantidad mayor a 1 implica un boleto por visitante con datos individuales; el asistente debe recolectar nombres y apellidos de cada uno.
- No se modelan reintentos, timeouts ni idempotencia de la pasarela, conforme al alcance del diagrama de secuencia.
- La validación de boletos se implementa en US-019 y la consulta posterior en US-015.





# US-014 — Reservar visita guiada en línea

**Historia:** Como **Visitante**, quiero **reservar una visita guiada eligiendo idioma, horario disponible, tipo de entrada y datos del visitante** para **participar en una visita con un guía especializado y recibir un boleto con serial y QR**.

## Precondiciones

- US-006, US-007, US-012, US-020, US-021, US-022 y US-042 completadas.
- Existen `tours` programados con cupo disponible y guías con idiomas asignados.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `schedules`, `guides`, `languages`, `guides_languages`, `ticket_types`, `tickets`, `exhibitions`.
- **Estados o campos clave:** `tickets.tour_id`, `visit_date`, `names`, `surnames`, `unit_price`, `final_price`; `tours.max_capacity`, `schedules.day`, `start_time`, `end_time`; idioma del guía.
- **Reglas/invariantes:** el tour debe existir; el guía debe dominar el idioma elegido; la fecha de visita debe corresponder al día semanal del horario (`schedules.day` ISO 1–7); la disponibilidad se calcula como boletos reservados con ese `tour_id` menor que `max_capacity`; precio según exposición y descuento del tipo de entrada; nombres y apellidos obligatorios.

## Flujo principal

1. El visitante accede a `/visitas-guiadas/reservar` y elige exposición y fecha de visita.
2. Selecciona idioma y el sistema muestra los tours disponibles para esa fecha, ordenados por horario.
3. El visitante selecciona tour, tipo de entrada (U46) y cantidad.
4. Registra nombres y apellidos de cada visitante (U47).
5. El sistema verifica disponibilidad de la visita (U50): tour existente, idioma del guía y cupo disponible.
6. El visitante confirma y realiza el pago simulado (U48).
7. Si el pago se aprueba, el sistema crea los boletos con `tour_id`, `visit_date` y precios calculados.
8. El sistema genera serial y QR de cada boleto (U49) y notifica al guía (U51).
9. Se muestra la confirmación con comprobante QR/serial.

## Flujos alternos / errores

- Si no hay tours disponibles para el idioma/fecha, mostrar estado vacío con opciones alternativas.
- Si el cupo está lleno o se agota durante la confirmación, bloquear la reserva e impedir sobreventa.
- Si el número de boletos solicitado excede el cupo restante, rechazar con mensaje claro.
- Si el pago se rechaza, no crear boletos ni consumir cupo.
- Si el pago se aprueba y falla la persistencia, solicitar reembolso simulado y no emitir boletos.
- Si el idioma no lo domina ningún guía del tour, el tour no aparece como disponible.

## Criterios de aceptación

- [ ] Dado un tour con cupo disponible y guía con el idioma elegido, cuando el visitante completa la reserva con pago aprobado, entonces se crea el boleto con `tour_id`, `visit_date` y precios correctos.
- [ ] Dado un tour con cupo lleno, cuando el visitante intenta reservar, entonces el sistema impide la reserva y no lo muestra como disponible.
- [ ] Dado un tour cuyo horario es de un día distinto a la fecha de visita, cuando se valida la disponibilidad, entonces no se ofrece.
- [ ] Dado un pago rechazado, cuando finaliza el intento, entonces no se crea boleto ni se incrementa el cupo ocupado.
- [ ] Dado un boleto de visita guiada emitido, cuando se muestra la confirmación, entonces incluye serial, QR y datos del tour (guía, día y horario).
- [ ] Dada una reserva confirmada, cuando el guía consulta sus visitas asignadas, entonces la visita aparece notificada/visible.

## Notas / riesgos / decisiones pendientes

- El mecanismo concreto de notificación al guía (U51) no tiene tabla ni servicio de correo en el stack; se asume aviso en la aplicación visible en «Mis visitas». Definir si se requiere correo externo.
- No se almacena idioma en `tickets`; el idioma se deriva del guía del tour y sus `guides_languages`.
- La reserva concurrente debe ejecutarse en transacción para evitar sobreventa del cupo.
- Los horarios son bloques semanales recurrentes; la reserva debe validar el día de la semana de `visit_date`.





# US-015 — Consultar reserva o boleto

**Historia:** Como **Visitante u Operador**, quiero **consultar un boleto o reserva existente** para **verificar sus datos, su serial/QR y, si aplica, su visita guiada**.

## Precondiciones

- US-007, US-013 y US-014 completadas.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`, `ticket_types`, `exhibitions`, `tours`, `schedules`, `guides`.
- **Estados o campos clave:** `tickets.id`, `names`, `surnames`, `exhibition_id`, `ticket_type_id`, `tour_id`, `visit_date`, `unit_price`, `final_price`, `purchased_at`; serial/QR.
- **Reglas/invariantes:** el visitante solo accede a un boleto si aporta datos que coinciden (por ejemplo ID + nombres + apellidos o serial); el operador puede buscar y filtrar desde el backoffice; no se muestran datos de otros visitantes sin autorización.

## Flujo principal

1. **Visitante:** accede a `/reservas/consultar` e ingresa el ID del boleto con nombres y apellidos, o su serial/QR.
2. **Operador:** accede a `/admin/reservas` y busca/filtra boletos por ID, nombre, exposición, fecha o tipo.
3. El sistema valida la identidad del visitante o la sesión/autorización del operador.
4. Si coincide, muestra el detalle: exposición, tipo de entrada, precios, fecha de compra, fecha de visita y datos del tour/guía/horario si aplica.
5. Muestra el serial y el código QR del boleto para consulta o impresión.

## Flujos alternos / errores

- Si los datos no coinciden o el boleto no existe, mostrar mensaje genérico sin revelar información.
- Si el serial/QR es inválido o manipulado, rechazar la consulta.
- Si el boleto no tiene `tour_id`, indicar que no incluye visita guiada.
- Si la consulta del operador no tiene resultados, mostrar estado vacío con filtros limpiables.

## Criterios de aceptación

- [ ] Dado un boleto existente y los datos correctos del visitante, cuando consulta, entonces ve el detalle completo con serial y QR.
- [ ] Dados datos que no coinciden, cuando el visitante intenta consultar, entonces el sistema no muestra el boleto.
- [ ] Dado un operador autenticado, cuando busca por nombre, fecha o exposición en `/admin/reservas`, entonces obtiene los boletos que coinciden.
- [ ] Dado un boleto con `tour_id`, cuando se consulta el detalle, entonces se muestra la visita guiada con guía y horario.
- [ ] Dado un boleto sin `tour_id`, cuando se consulta, entonces se indica que no incluye visita guiada.

## Notas / riesgos / decisiones pendientes

- El esquema no incluye un código de reserva adicional; la consulta del visitante puede resolverse con ID + nombres + apellidos o con el serial firmado.
- Corresponde a las pantallas UI-P07 y UI-A04.





# US-016 — Cancelar reserva de visita guiada

**Historia:** Como **Visitante u Operador**, quiero **cancelar una reserva de visita guiada existente** para **liberar el cupo y notificar al guía cuando ya no se realizará la visita**.

## Precondiciones

- US-014 y US-015 completadas.
- Existe una reserva de visita guiada (`tickets.tour_id` no nulo).

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`, `tours`, `schedules`, `guides`.
- **Estados o campos clave:** `tickets.tour_id`, `visit_date`, `names`, `surnames`; cupo del tour; notificación al guía.
- **Reglas/invariantes:** solo se cancelan boletos con visita guiada (`tour_id` no nulo); el visitante debe acreditar los datos del boleto o el operador debe tener sesión autorizada; al cancelar se libera el cupo del tour y se notifica al guía.

## Flujo principal

1. El visitante o el operador localiza la reserva (U52) mediante la consulta correspondiente.
2. El sistema verifica que el boleto corresponda a una visita guiada.
3. Se muestra la confirmación explicando la consecuencia de la cancelación.
4. Al confirmar, el sistema elimina la reserva del boleto (o la marca como cancelada según la decisión de esquema) y libera el cupo.
5. El sistema notifica al guía (U51) sobre la cancelación.
6. Se muestra confirmación al usuario y, si aplica, el reembolso simulado.

## Flujos alternos / errores

- Si el boleto no existe o los datos no coinciden, rechazar sin revelar información.
- Si el boleto no incluye visita guiada, indicar que no es cancelable mediante este caso de uso.
- Si la notificación al guía falla, la cancelación debe completarse igualmente y registrar el fallo.
- Si la reserva ya fue cancelada o la visita ya ocurrió, impedir una nueva cancelación.

## Criterios de aceptación

- [ ] Dada una reserva de visita guiada existente, cuando el visitante acredita sus datos y confirma la cancelación, entonces la reserva se cancela y el cupo se libera.
- [ ] Dado un operador autenticado, cuando cancela una reserva desde el backoffice, entonces el sistema actualiza la reserva y notifica al guía.
- [ ] Dado un boleto sin `tour_id`, cuando se intenta cancelar con este flujo, entonces el sistema lo rechaza indicando que no es una reserva de visita guiada.
- [ ] Dada una cancelación exitosa, cuando el guía consulta sus visitas, entonces la reserva aparece cancelada o ya no figura como activa.

## Notas / riesgos / decisiones pendientes

- El esquema `tickets` no tiene campo de estado ni de cancelación; se debe decidir si cancelar elimina la fila o si se añade un estado/fecha de cancelación para conservar historial. Impacto en cupo y reembolso debe definirse junto con la decisión.
- Política de reembolso y plazo límite de cancelación: pendiente de definir.
- Corresponde a U04 en los diagramas de cliente y operador; el diseño de interfaces no la asigna a una pantalla específica.





# US-017 — Vender entrada en taquilla

**Historia:** Como **Operador**, quiero **vender entradas en taquilla seleccionando exposición, fecha, tipo de entrada y datos del visitante** para **emitir boletos con serial y QR para visitantes presenciales**.

## Precondiciones

- US-006, US-007, US-008, US-012 y US-013 completadas.
- El operador tiene sesión activa con rol `operator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `ticket_types`, `tickets`.
- **Estados o campos clave:** `tickets.exhibition_id`, `ticket_type_id`, `tour_id` nulo, `names`, `surnames`, `unit_price`, `final_price`, `purchased_at`, `visit_date`; serial/QR.
- **Reglas/invariantes:** las mismas reglas de US-013: exposición existente y vigente para la fecha, precio base de la exposición, descuento del tipo de entrada, `0 <= final_price <= unit_price`, nombres y apellidos obligatorios, un boleto por visitante.

## Flujo principal

1. El operador accede a `/admin/taquilla` (UI-A03).
2. Selecciona exposición y fecha de visita; el sistema verifica disponibilidad de la exposición (U45).
3. Selecciona tipo de entrada (U46) y cantidad.
4. Registra nombres y apellidos de cada visitante (U47).
5. Revisa el resumen de precios y confirma.
6. El sistema procesa el pago simulado (U48).
7. Si se aprueba, crea los boletos y genera serial y QR de cada uno (U49).
8. Muestra/permite imprimir el comprobante con QR y serial.

## Flujos alternos / errores

- Si la exposición no está vigente para la fecha o no existe, bloquear la venta.
- Si faltan datos obligatorios del visitante, mostrar validación por campo.
- Si el pago simulado es rechazado, no crear boletos y permitir reintentar/corregir.
- Si el pago se aprueba y falla la persistencia, solicitar reembolso simulado y no emitir boletos.
- Si el operador pierde la sesión, redirigir al login sin perder la operación en curso cuando sea posible.

## Criterios de aceptación

- [ ] Dado un operador autenticado y una exposición vigente, cuando completa la venta con pago aprobado, entonces se crean los boletos con los precios y datos del visitante correctos.
- [ ] Dado un pago rechazado, cuando finaliza la operación, entonces no se crea ningún boleto.
- [ ] Dado un boleto emitido en taquilla, cuando se muestra el comprobante, entonces incluye serial y QR descargable/imprimible.
- [ ] Dado un usuario sin rol Operador, cuando intenta acceder a la taquilla, entonces el sistema lo rechaza.
- [ ] Dada una venta con cantidad N, cuando se completa, entonces se emite un boleto con QR y serial por visitante.

## Notas / riesgos / decisiones pendientes

- Reutiliza el caso de uso y servicio de dominio de compra de US-013, con una entrada adaptada al backoffice.
- El pago es simulado y no procesa cobros reales.
- Corresponde a UI-A03.





# US-018 — Registrar reserva de visita guiada en taquilla

**Historia:** Como **Operador**, quiero **registrar reservas de visitas guiadas en taquilla seleccionando tour, tipo de entrada y datos del visitante** para **emitir boletos de visita guiada con serial y QR y notificar al guía**.

## Precondiciones

- US-006, US-007, US-008 y US-014 completadas.
- El operador tiene sesión activa con rol `operator`; existen tours disponibles.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `schedules`, `guides`, `languages`, `guides_languages`, `ticket_types`, `tickets`, `exhibitions`.
- **Estados o campos clave:** `tickets.tour_id`, `visit_date`, `names`, `surnames`, `unit_price`, `final_price`; cupo `tours.max_capacity`.
- **Reglas/invariantes:** tour existente y con cupo; fecha de visita coherente con el día semanal del horario; guía con el idioma elegido; precio con descuento válido; no sobreventa; un boleto por visitante; nombres y apellidos obligatorios.

## Flujo principal

1. El operador abre la pantalla de reserva de visita guiada en taquilla (UI-A19).
2. Elige exposición, fecha, idioma y tour disponible.
3. Selecciona tipo de entrada (U46) y cantidad.
4. Registra nombres y apellidos de cada visitante (U47).
5. El sistema verifica disponibilidad (U50): tour, idioma, día de horario y cupo.
6. El operador confirma y se procesa el pago simulado (U48).
7. Si se aprueba, se crean los boletos con `tour_id`, `visit_date` y precios (U49).
8. El sistema genera serial y QR, notifica al guía (U51) y muestra el comprobante.
9. El operador puede consultar la reserva creada (U52).

## Flujos alternos / errores

- Si no hay tours para el idioma/fecha, mostrar estado vacío y permitir cambiar filtros.
- Si el cupo se agota, rechazar la reserva e impedir sobreventa.
- Si el pago se rechaza, no crear boletos ni consumir cupo.
- Si falla la persistencia tras un cobro aprobado, solicitar reembolso simulado.
- Si el tour no existe o el día no coincide, no ofrecerlo como disponible.

## Criterios de aceptación

- [ ] Dado un operador autenticado y un tour disponible, cuando completa la reserva con pago aprobado, entonces se crea el boleto con `tour_id` y precio correcto.
- [ ] Dado un tour con cupo lleno, cuando el operador intenta reservar, entonces el sistema lo impide.
- [ ] Dada una reserva exitosa, cuando se muestra el comprobante, entonces incluye serial y QR del boleto.
- [ ] Dada una reserva exitosa, cuando el guía consulta sus visitas asignadas, entonces la visita está disponible.
- [ ] Dado un pago rechazado, cuando finaliza el intento, entonces no se crea boleto ni se ocupa cupo.

## Notas / riesgos / decisiones pendientes

- El diseño de interfaces no tenía pantalla específica para U06; se propone añadir UI-A19 «Reserva de visita guiada en taquilla» (ver actualización del documento de interfaces).
- Mecanismo de notificación al guía pendiente de definición (aviso en aplicación visible en Mis visitas).
- Debe usarse transacción para reservar cupo sin sobreventa.





# US-019 — Validar ticket

**Historia:** Como **Operador**, quiero **validar un boleto escaneando su código QR o ingresando ID, nombres y apellidos** para **confirmar que el boleto es auténtico y corresponde al visitante antes de permitir el acceso**.

## Precondiciones

- US-007, US-008, US-013 y US-017 completadas.
- Existen boletos emitidos en `tickets`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`, `exhibitions`, `ticket_types`, `tours`, `schedules`.
- **Estados o campos clave:** `tickets.id`, `names`, `surnames`, `visit_date`, `exhibition_id`, `tour_id`; serial firmado.
- **Reglas/invariantes:** el QR contiene el serial firmado por la aplicación; validación por QR verifica firma, existencia del boleto y coincidencia de metadatos; validación manual exige ID + nombres + apellidos coincidentes; comparación de texto normalizada (sin espacios sobrantes y sin distinguir mayúsculas); no modifica el boleto porque el esquema no tiene estado de validación.

## Flujo principal

1. El operador accede a `/admin/validar` o a la pantalla UI-A08.
2. **Vía QR:** escanea el código con la cámara o lector; el sistema obtiene el serial.
3. El sistema verifica la firma del serial con US-007, recupera el boleto y comprueba que sus metadatos coincidan.
4. **Vía manual:** el operador ingresa ID del ticket, nombres y apellidos del visitante.
5. El sistema busca el boleto por ID y compara nombres y apellidos normalizados.
6. Si todo coincide, muestra resultado «Boleto válido» con los datos principales (exposición, fecha, tipo, tour si aplica).
7. Si no coincide, muestra resultado «Boleto inválido» sin revelar datos sensibles.

## Flujos alternos / errores

- Si el QR no puede leerse o el serial tiene formato inválido, indicar que el código no es legible/válido y permitir intentar de nuevo o usar validación manual.
- Si la firma no es válida o fue manipulada, rechazar como inválido.
- Si el boleto no existe, rechazar con mensaje genérico.
- Si el ID existe pero nombres o apellidos no coinciden, rechazar sin mostrar el boleto.
- Si la cámara no está disponible o se deniega el permiso, permitir la validación manual.

## Criterios de aceptación

- [ ] Dado un operador autenticado y un boleto con QR válido, cuando escanea el código, entonces el sistema valida la firma y muestra «Boleto válido» con sus datos.
- [ ] Dado un QR con serial alterado o firma inválida, cuando se escanea, entonces el sistema lo rechaza.
- [ ] Dados ID, nombres y apellidos correctos, cuando se usa la validación manual, entonces el sistema acepta el boleto.
- [ ] Dado un ID existente con nombres o apellidos incorrectos, cuando se valida manualmente, entonces el sistema rechaza sin mostrar datos del boleto.
- [ ] Dado un código ilegible o cámara no disponible, cuando el operador opta por la vía manual, entonces puede completar la validación manual.
- [ ] Dado un usuario sin rol Operador, cuando intenta acceder a la validación, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- `tickets` no tiene campo de estado de validación (`validated_at`/`used`); si se desea impedir reutilización del boleto, se requerirá cambio de esquema. Por ahora la validación es una verificación de autenticidad y coincidencia.
- La lectura de QR en navegador se realizará con `@zxing/browser`; se debe contemplar el permiso de cámara.
- Corresponde a UI-A08; los datos manuales son ID + nombres + apellidos, según decisión del producto.





# US-020 — Gestionar guías

**Historia:** Como **Operador**, quiero **registrar guías vinculados a un usuario del sistema, consultarlos y asignarles idiomas** para **contar con guías especializados disponibles para las visitas guiadas**.

## Precondiciones

- US-002 y US-008 completadas.
- Existen usuarios activos en `users` sin registro de guía y el catálogo de idiomas en `languages`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `guides`, `users`, `languages`, `guides_languages`.
- **Estados o campos clave:** `guides.user_id` único, `names`, `surnames`; `guides_languages.guide_id`, `language_id`; `users.is_active`.
- **Reglas/invariantes:** relación 1:1 entre usuario y guía (`uq_guides_user_id`); solo se asocia un usuario activo que no tenga guía; nombres y apellidos obligatorios; un guía puede tener varios idiomas (N:M, PK compuesta); no se repite el mismo idioma para el mismo guía.

## Flujo principal

1. El operador accede a `/admin/guias` (UI-A05).
2. El sistema lista los guías registrados y permite buscar/consultar (U53).
3. El operador elige «Registrar guía» (U08).
4. Selecciona un usuario activo sin guía asociado e ingresa nombres y apellidos.
5. El sistema valida unicidad y guarda el guía.
6. El operador consulta los idiomas del guía y asigna uno o más idiomas del catálogo (U55).
7. El sistema guarda las asociaciones y muestra la ficha actualizada.

## Flujos alternos / errores

- Si el usuario seleccionado ya tiene guía, impedir el registro con mensaje claro.
- Si el usuario está inactivo, no ofrecerlo o rechazarlo.
- Si faltan nombres o apellidos, mostrar validación por campo.
- Si se intenta asignar un idioma ya asignado, evitar duplicado.
- Si no hay usuarios disponibles, mostrar estado vacío con explicación.

## Criterios de aceptación

- [ ] Dado un usuario activo sin guía, cuando el operador registra el guía con nombres y apellidos, entonces se crea el registro en `guides` con `user_id` único.
- [ ] Dado un usuario que ya es guía, cuando se intenta registrar otro guía con ese usuario, entonces el sistema lo rechaza.
- [ ] Dado un guía registrado, cuando el operador le asigna uno o varios idiomas, entonces se crean las filas en `guides_languages` sin duplicados.
- [ ] Dado un operador autenticado, cuando consulta guías, entonces ve el listado con sus datos e idiomas asignados.
- [ ] Dado un usuario sin rol Operador, cuando intenta gestionar guías, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- No existe caso de uso de gestión de usuarios; los usuarios guía deben existir previamente (seed/administración de BD).
- No hay casos de uso de edición o eliminación de guía; la historia cubre registro, consulta y asignación de idiomas.
- Corresponde a UI-A05 y cubre los includes U53 y U55.





# US-021 — Gestionar horarios

**Historia:** Como **Operador**, quiero **registrar y consultar los horarios de atención de visitas guiadas** para **definir los bloques semanales sobre los que se programan tours y trabajan los guías**.

## Precondiciones

- US-008 completada.
- El operador tiene sesión activa con rol `operator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `schedules`.
- **Estados o campos clave:** `day` (1–7 ISO: 1 lunes … 7 domingo), `start_time`, `end_time`.
- **Reglas/invariantes:** `day` entre 1 y 7; `end_time > start_time`; el horario es un bloque semanal recurrente, no una fecha puntual; el cupo se define en `tours.max_capacity`, no en `schedules`.

## Flujo principal

1. El operador accede a `/admin/horarios` (UI-A06).
2. El sistema lista los horarios registrados (U54) ordenados por día y hora.
3. El operador selecciona «Registrar horario» (U09).
4. Ingresa día de la semana, hora de inicio y hora de fin.
5. El sistema valida rango de día y que fin sea posterior al inicio.
6. Guarda el horario y lo muestra en el listado.

## Flujos alternos / errores

- Si el día está fuera de 1–7, rechazar con validación.
- Si la hora de fin es menor o igual a la de inicio, rechazar con mensaje claro.
- Si faltan campos, mostrar validación junto al campo.
- Si no existen horarios, mostrar estado vacío en el listado.

## Criterios de aceptación

- [ ] Dado un operador autenticado, cuando registra un horario con día válido y `end_time > start_time`, entonces se guarda en `schedules` y aparece en la lista.
- [ ] Dado un horario con día 0 u 8, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dado un horario con hora de fin menor o igual a la de inicio, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dado un operador autenticado, cuando consulta `/admin/horarios`, entonces ve todos los horarios ordenados.
- [ ] Dado un usuario sin rol Operador, cuando intenta gestionar horarios, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema no impone unicidad en `(day, start_time, end_time)`; debe decidirse si se permiten horarios duplicados o si se valida en la aplicación.
- No hay casos de uso de actualización o eliminación de horarios; la historia cubre registro y consulta (U09 y U54).
- Corresponde a UI-A06.





# US-022 — Programar visita guiada y notificar al guía

**Historia:** Como **Operador**, quiero **programar una visita guiada combinando un guía, un horario y un cupo máximo, y notificar al guía** para **dejar disponibles tours reservables por los visitantes**.

## Precondiciones

- US-008, US-020 y US-021 completadas.
- Existen guías registrados (con sus idiomas) y horarios definidos en `schedules`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `guides`, `schedules`.
- **Estados o campos clave:** `tours.guide_id`, `schedule_id`, `max_capacity`; guía y horario existentes.
- **Reglas/invariantes:** `max_capacity > 0`; un guía no puede repetir el mismo horario (`uq_tours_guide_schedule`); guía y horario deben existir; la notificación al guía (U51) se dispara al programar el tour.

## Flujo principal

1. El operador accede a `/admin/visitas-guiadas` (UI-A07).
2. Consulta los guías disponibles (U53) y elige uno.
3. Consulta los horarios disponibles (U54) y elige uno.
4. Ingresa el cupo máximo de la visita.
5. El sistema valida existencia, cupo > 0 y que el guía no tenga ya ese horario.
6. Guarda el tour en `tours` y lo lista como visita programada.
7. El sistema notifica al guía (U51) y el tour queda visible en sus visitas asignadas.

## Flujos alternos / errores

- Si el guía ya tiene un tour en ese horario, rechazar con mensaje claro.
- Si el cupo es menor o igual a cero, mostrar validación.
- Si no hay guías o horarios disponibles, mostrar estado vacío y enlaces a sus respectivas gestiones.
- Si la notificación falla, el tour se guarda igualmente y se registra el fallo para aviso.

## Criterios de aceptación

- [ ] Dado un guía y un horario existentes, cuando el operador programa un tour con cupo > 0, entonces se crea el registro en `tours`.
- [ ] Dado un guía que ya tiene ese horario asignado, cuando se intenta programar otro tour, entonces el sistema lo rechaza.
- [ ] Dado un cupo menor o igual a cero, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dado un tour programado, cuando el guía consulta sus visitas asignadas, entonces el tour aparece visible como notificado.
- [ ] Dado un usuario sin rol Operador, cuando intenta programar visitas, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- No existe tabla de notificaciones ni servicio de correo en el stack; la notificación U51 se asume como aviso visible en la aplicación (Mis visitas). Definir si se requiere correo externo.
- Corresponde a UI-A07 y a los includes U53, U54 y U51.
- Si el guía puede crear sus propios tours mediante US-042, ambos flujos comparten la restricción de unicidad guía-horario.





# US-023 — Gestionar museos externos

**Historia:** Como **Curador**, quiero **registrar, consultar, actualizar y eliminar museos externos** para **mantener actualizado el catálogo de instituciones que pueden prestar obras al museo**.

## Precondiciones

- US-008 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `external_museums`; referenciada por `artworks.owner_museum_id` y `loan_agreements.external_museum_id`.
- **Estados o campos clave:** `external_museums.id`, `name` (único, obligatorio).
- **Reglas/invariantes:** no puede existir dos museos con el mismo nombre (`uq_external_museums_name`); no se puede eliminar un museo referenciado por obras o convenios (`ON DELETE RESTRICT`).

## Flujo principal

1. El curador accede a `/admin/museos-externos` (UI-A09).
2. El sistema lista los museos externos y permite buscarlos (U15).
3. Para registrar (U14), ingresa el nombre; el sistema valida unicidad y guarda.
4. Para actualizar (U16), edita el nombre y guarda con las mismas validaciones.
5. Para eliminar (U17), confirma la acción; el sistema elimina si no tiene referencias.

## Flujos alternos / errores

- Si el nombre está vacío o supera 150 caracteres, mostrar validación.
- Si el nombre ya existe, rechazar con mensaje claro.
- Si el museo está referenciado por obras o convenios, bloquear la eliminación y explicar el motivo.
- Si el registro a editar/eliminar no existe, informar que ya no está disponible.

## Criterios de aceptación

- [ ] Dado un nombre válido no existente, cuando el curador lo registra, entonces se crea el museo externo.
- [ ] Dado un nombre ya registrado, cuando se intenta registrar o actualizar, entonces el sistema lo rechaza.
- [ ] Dado un museo referenciado por una obra o convenio, cuando se intenta eliminar, entonces el sistema lo bloquea mostrando el motivo.
- [ ] Dado un museo sin referencias, cuando el curador confirma su eliminación, entonces se elimina.
- [ ] Dado un usuario sin rol Curador, cuando intenta gestionar museos externos, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- La entidad solo tiene `name`; no se modelan contacto, país ni otros datos.
- Corresponde a UI-A09 y a los casos U10 (paraguas) y U14–U17.





# US-024 — Gestionar ubicaciones

**Historia:** Como **Curador**, quiero **registrar, consultar, actualizar y eliminar salas de exhibición y bóvedas** para **disponer de las ubicaciones donde se almacenan y exhiben las obras**.

## Precondiciones

- US-008 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `locations`; referenciada por `artworks.location_id`.
- **Estados o campos clave:** `locations.id`, `name` (único, requerido), `type` (`room` o `vault`).
- **Reglas/invariantes:** `type IN ('room','vault')`; nombre único (`uq_locations_name`); no se elimina una ubicación con obras asignadas (`ON DELETE RESTRICT`); el Encargado de inventario tiene acceso de solo consulta (U19).

## Flujo principal

1. El curador accede a `/admin/ubicaciones` (UI-A10).
2. El sistema lista y permite consultar ubicaciones (U19).
3. Registra una ubicación indicando nombre y tipo (U18).
4. Actualiza nombre o tipo (U20) con las mismas validaciones.
5. Elimina una ubicación no referenciada tras confirmar (U21).

## Flujos alternos / errores

- Si el nombre está vacío o duplicado, rechazar con validación.
- Si el tipo no es `room` ni `vault`, rechazar.
- Si la ubicación tiene obras asignadas, bloquear la eliminación y explicar el motivo.
- Si el Encargado de inventario intenta crear, editar o eliminar, denegar la acción.

## Criterios de aceptación

- [ ] Dado un nombre válido y un tipo `room` o `vault`, cuando el curador registra la ubicación, entonces se guarda correctamente.
- [ ] Dado un nombre de ubicación duplicado, cuando se intenta registrar o actualizar, entonces se rechaza.
- [ ] Dada una ubicación con obras asignadas, cuando se intenta eliminar, entonces se bloquea mostrando el motivo.
- [ ] Dado un encargado de inventario autenticado, cuando consulta ubicaciones, entonces puede verlas pero no modificarlas.
- [ ] Dado un usuario sin rol Curador, cuando intenta crear o modificar ubicaciones, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Corresponde a UI-A10; el caso U19 también se utiliza en US-034 y US-038.
- No se modela capacidad ni descripción de la ubicación.





# US-025 — Gestionar exposiciones

**Historia:** Como **Curador**, quiero **registrar, consultar, actualizar y cancelar exposiciones permanentes y temporales** para **mantener la oferta cultural del museo y habilitar la venta de entradas y los préstamos de obras**.

## Precondiciones

- US-008 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`; referenciada por `tickets`, `loan_agreements` y `exhibitions_artworks`.
- **Estados o campos clave:** `title`, `type` (`permanent`/`temporary`), `start_date`, `end_date`, `ticket_price`.
- **Reglas/invariantes:** permanente exige `start_date` y `end_date` nulos; temporal exige ambas fechas y `end_date > start_date`; `ticket_price >= 0`; título obligatorio (máx. 200 caracteres).

## Flujo principal

1. El curador accede a `/admin/exposiciones` (UI-A11).
2. Consulta el listado y busca exposiciones (U23).
3. Registra una exposición (U22): título, tipo, fechas según tipo y precio.
4. Actualiza los datos de una exposición existente (U24) respetando las reglas.
5. Cancela una exposición (U25) tras confirmación; el sistema solo permite la operación si no hay boletos ni convenios asociados.

## Flujos alternos / errores

- Si es permanente y se envían fechas, o es temporal y falta alguna fecha, rechazar con validación.
- Si `end_date <= start_date`, rechazar.
- Si el precio es negativo, rechazar.
- Si la exposición tiene boletos o convenios asociados, bloquear la cancelación/eliminación y explicar el motivo.
- Si no existe, informar que ya no está disponible.

## Criterios de aceptación

- [ ] Dado un curador autenticado, cuando registra una exposición permanente sin fechas y precio no negativo, entonces se guarda correctamente.
- [ ] Dado un curador autenticado, cuando registra una exposición temporal con fechas válidas, entonces se guarda correctamente.
- [ ] Dada una exposición temporal con `end_date <= start_date`, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dada una exposición con boletos o convenios, cuando se intenta cancelar, entonces el sistema lo bloquea mostrando el motivo.
- [ ] Dada una exposición sin boletos ni convenios, cuando el curador confirma la cancelación, entonces se elimina y muestra confirmación.
- [ ] Dado el listado, cuando el curador consulta exposiciones, entonces ve tipo, fechas y precio.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campo de estado «cancelada»: la cancelación se modela como eliminación bloqueada por FK `RESTRICT` de `tickets` y `loan_agreements`. Si se requiere conservar historial, habría que añadir un estado.
- `exhibitions_artworks` tiene `ON DELETE CASCADE`; al eliminar una exposición sin boletos ni convenios se eliminan sus asociaciones de obras.
- Corresponde a UI-A11.





# US-026 — Asignar obras a exposición

**Historia:** Como **Curador**, quiero **asociar y desasociar obras del inventario a una exposición** para **definir su contenido artístico y publicarlo en el catálogo y detalle público**.

## Precondiciones

- US-025 y US-035 completadas.
- Existen exposiciones y obras registradas en `artworks`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions_artworks`, `exhibitions`, `artworks`.
- **Estados o campos clave:** `exhibition_id`, `artwork_id` (PK compuesta).
- **Reglas/invariantes:** una obra no puede estar duplicada en la misma exposición (PK compuesta); exposición y obra deben existir; la relación es N:M; al eliminar exposición u obra, las asociaciones se eliminan por `ON DELETE CASCADE`; no se restringe tipo de propiedad, por lo que pueden asignarse obras propias y prestadas.

## Flujo principal

1. El curador abre `/admin/exposiciones` y selecciona una exposición, consultándola (U23).
2. El sistema muestra las obras actualmente asignadas.
3. El curador busca y consulta obras disponibles (U35) con filtros por nombre, autor, tipo, corriente o ubicación.
4. Selecciona una o más obras y confirma la asignación (U33).
5. El sistema valida que no estén ya asignadas y guarda las filas en `exhibitions_artworks`.
6. El curador puede desasociar una obra previamente asignada tras confirmación.
7. El catálogo público de la exposición refleja las obras asignadas.

## Flujos alternos / errores

- Si la obra ya está asignada a la exposición, impedir duplicado con mensaje claro.
- Si la exposición o la obra no existen, rechazar la operación.
- Si no hay obras disponibles, mostrar estado vacío.
- Si se intenta quitar una obra y falla la operación, conservar la asignación existente.

## Criterios de aceptación

- [ ] Dadas una exposición y una obra existentes, cuando el curador las asigna, entonces se crea la fila en `exhibitions_artworks`.
- [ ] Dada una obra ya asignada a la misma exposición, cuando se intenta asignar de nuevo, entonces el sistema lo rechaza.
- [ ] Dada una exposición con obras asignadas, cuando el curador consulta su detalle en backoffice, entonces ve las obras asociadas.
- [ ] Dada una obra asignada, cuando el curador la desasocia, entonces deja de mostrarse en la exposición pública.
- [ ] Dado un usuario sin rol Curador, cuando intenta asignar obras, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- No se valida en esquema que las obras asignadas estén en sala ni que la exposición sea temporal; las reglas de negocio adicionales pueden añadirse en aplicación si se requieren.
- Corresponde a UI-A11 y a los includes U23 y U35.





# US-027 — Solicitar préstamo de obras

**Historia:** Como **Curador**, quiero **crear solicitudes de préstamo de obras a un museo externo para una exposición temporal** para **iniciar un convenio que permita incorporar obras prestadas a la exposición**.

## Precondiciones

- US-023, US-025 y US-035 completadas.
- Existen museo externo, exposición y obras registradas.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`, `external_museums`, `exhibitions`, `artworks`.
- **Estados o campos clave:** `loan_agreements.status` inicia en `requested`, `start_date`, `end_date`, `signed_at` nulo; `loan_items.status` inicia en `requested`, `received_at` y `returned_at` nulos.
- **Reglas/invariantes:** `end_date > start_date`; un convenio por combinación `(exhibition_id, external_museum_id)` (`uq_loan_agreements_exhibition_museum`); al menos una obra solicitada; obras y referencias existentes; sin duplicar `(loan_agreement_id, artwork_id)`; la exposición debería ser temporal (regla de negocio a validar en aplicación).

## Flujo principal

1. El curador accede a `/admin/convenios` (UI-A12) y elige «Nueva solicitud».
2. Consulta y selecciona el museo externo (U15).
3. Consulta y selecciona la exposición temporal (U23).
4. Ingresa fecha de inicio y fin del préstamo.
5. Consulta obras (U35) y selecciona las obras incluidas.
6. El sistema valida fechas, unicidad exposición–museo, referencias y obras seleccionadas.
7. Guarda el convenio en estado `requested` y cada ítem en estado `requested`.
8. Muestra el detalle del convenio con sus ítems.

## Flujos alternos / errores

- Si `end_date <= start_date`, rechazar con validación.
- Si ya existe un convenio para la misma exposición y museo, rechazar con mensaje claro.
- Si no se selecciona al menos una obra, rechazar o impedir guardar.
- Si el museo, la exposición o alguna obra no existen, rechazar.
- Si la exposición no es temporal, advertir/rechazar según regla de negocio acordada.

## Criterios de aceptación

- [ ] Dados museo, exposición, fechas válidas y al menos una obra, cuando el curador guarda la solicitud, entonces se crea `loan_agreements` en `requested` con sus `loan_items` en `requested`.
- [ ] Dado un convenio ya existente para la misma exposición y museo, cuando se intenta crear otro, entonces el sistema lo rechaza.
- [ ] Dadas fechas con `end_date <= start_date`, cuando se intenta guardar, entonces se rechaza.
- [ ] Dado un convenio creado, cuando el curador abre su detalle, entonces ve museo, exposición, fechas y obras solicitadas.
- [ ] Dado un usuario sin rol Curador, cuando intenta solicitar préstamos, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema no restringe que la exposición sea temporal ni que las obras pertenezcan al museo externo; se recomienda validarlo en la capa de aplicación.
- `signed_at` permanece nulo hasta formalizar (US-029).
- Corresponde a UI-A12 y a los includes U15, U23 y U35.





# US-028 — Registrar respuesta de solicitud de préstamo

**Historia:** Como **Curador**, quiero **registrar la aprobación o el rechazo del museo externo sobre una solicitud de préstamo** para **actualizar el estado del convenio y de sus obras según corresponda**.

## Precondiciones

- US-027 completada.
- Existe un convenio en estado `requested`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`.
- **Estados o campos clave:** `loan_agreements.status`: `requested` → `approved` o `rejected`; `loan_items.status`: `requested` → `rejected` cuando se rechaza el convenio.
- **Reglas/invariantes:** solo se puede responder un convenio en estado `requested`; al aprobar, el convenio pasa a `approved` y los ítems permanecen `requested`; al rechazar, convenio e ítems pasan a `rejected`; un convenio rechazado no admite acciones posteriores; la respuesta es a nivel de convenio completo (no rechazo parcial).

## Flujo principal

1. El curador abre el detalle de un convenio en estado `requested` (UI-A13).
2. Selecciona «Registrar respuesta».
3. Elige aprobado o rechazado según la respuesta del museo externo.
4. El sistema muestra confirmación de la consecuencia del cambio.
5. Al confirmar, actualiza el estado del convenio y, si se rechaza, el de todos sus ítems a `rejected`.
6. Muestra el detalle actualizado con insignia de estado.

## Flujos alternos / errores

- Si el convenio no está en estado `requested`, impedir la acción y explicar el estado actual.
- Si se intenta registrar respuesta sobre un convenio ya rechazado o aprobado, rechazar.
- Si falla la actualización, no dejar estados parciales (transacción).
- Si el usuario no es Curador, denegar la acción.

## Criterios de aceptación

- [ ] Dado un convenio `requested`, cuando el curador registra aprobación, entonces el convenio pasa a `approved` y sus ítems siguen en `requested`.
- [ ] Dado un convenio `requested`, cuando el curador registra rechazo, entonces el convenio y todos sus ítems pasan a `rejected`.
- [ ] Dado un convenio en `approved`, `rejected`, `formalized` o `closed`, cuando se intenta registrar respuesta, entonces el sistema lo rechaza.
- [ ] Dado un convenio rechazado, cuando se consulta su detalle, entonces no se ofrecen acciones posteriores.
- [ ] Dado un rechazo, cuando se consultan los ítems, entonces todos aparecen como `rejected`.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campos para fecha de respuesta ni observaciones del museo externo; no se persisten en esta historia.
- No se contempla rechazo parcial de obras, conforme al supuesto de alcance del diagrama de actividad.
- Corresponde a UI-A13.





# US-029 — Formalizar convenio temporal

**Historia:** Como **Curador**, quiero **formalizar un convenio aprobado registrando la fecha de firma** para **habilitar la recepción y el tránsito de las obras prestadas**.

## Precondiciones

- US-028 completada.
- Existe un convenio en estado `approved`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`.
- **Estados o campos clave:** `loan_agreements.status`: `approved` → `formalized`; `loan_agreements.signed_at` = fecha de firma.
- **Reglas/invariantes:** solo se formaliza un convenio en estado `approved`; la fecha de firma (`signed_at`) es obligatoria al formalizar; si faltan condiciones, el convenio permanece en `approved`; los ítems no cambian de estado en este paso.

## Flujo principal

1. El curador abre el detalle de un convenio `approved` (UI-A13).
2. Selecciona «Formalizar convenio».
3. Ingresa la fecha de firma.
4. El sistema valida estado `approved` y fecha válida.
5. Al confirmar, actualiza el convenio a `formalized` y guarda `signed_at`.
6. Muestra el detalle actualizado y habilita las acciones de recepción.

## Flujos alternos / errores

- Si el convenio no está `approved`, rechazar la formalización y explicar el estado.
- Si falta la fecha de firma o tiene formato inválido, mostrar validación y mantener el estado `approved`.
- Si falla la actualización, mantener el convenio en `approved`.
- Si el usuario no es Curador, denegar la acción.

## Criterios de aceptación

- [ ] Dado un convenio `approved` y una fecha de firma válida, cuando el curador formaliza, entonces el estado pasa a `formalized` y `signed_at` queda con la fecha ingresada.
- [ ] Dado un convenio `requested`, `rejected`, `formalized` o `closed`, cuando se intenta formalizar, entonces se rechaza.
- [ ] Dada una fecha de firma faltante o inválida, cuando se intenta formalizar, entonces el convenio permanece en `approved`.
- [ ] Dado un convenio formalizado, cuando se consulta el detalle, entonces se muestra la fecha de formalización y se habilitan las acciones siguientes.
- [ ] Dado un usuario sin rol Curador, cuando intenta formalizar, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El diagrama de actividad menciona «condiciones para formalizar» sin modelarlas en el esquema; se asume la fecha de firma como condición mínima. Si se requieren documentos o aprobaciones adicionales, habría que ampliar el modelo.
- Corresponde a UI-A13.





# US-030 — Registrar recepción de obras prestadas

**Historia:** Como **Curador**, quiero **registrar la recepción y verificación de las obras de un convenio formalizado** para **confirmar que las obras llegaron y están listas para asignarse a la exposición**.

## Precondiciones

- US-029, US-034 y US-035 completadas.
- Existe un convenio en estado `formalized` con ítems en `requested` o `in_transit`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_items`, `loan_agreements`, `artworks`.
- **Estados o campos clave:** `loan_items.status`: `requested`/`in_transit` → `received` → `verified`; `received_at` (timestamp con zona horaria); `returned_at` nulo.
- **Reglas/invariantes:** solo se recepcionan ítems de convenios `formalized`; `received_at` se registra al pasar a `received`; el estado `verified` se alcanza tras la verificación de la obra; `returned_at` debe ser nulo mientras no se devuelva; la regla `returned_at >= received_at` se valida en base de datos; un ítem `rejected` no puede recibirse.

## Flujo principal

1. El curador abre el detalle de un convenio `formalized` (UI-A13).
2. El sistema lista los ítems con su estado y datos de la obra.
3. El curador selecciona un ítem y registra su recepción; el sistema guarda `received_at` y estado `received`.
4. El curador registra la verificación de la obra; el sistema cambia el estado a `verified`.
5. Repite para cada ítem recibido.
6. El detalle del convenio refleja los estados y fechas actualizados.

## Flujos alternos / errores

- Si el convenio no está `formalized`, impedir la recepción.
- Si el ítem está `rejected`, `returned` o ya `verified`, rechazar la operación correspondiente.
- Si la obra no existe o el ítem no pertenece al convenio, rechazar.
- Si falla la actualización, no dejar estados parciales.

## Criterios de aceptación

- [ ] Dado un convenio `formalized` y un ítem `requested` o `in_transit`, cuando el curador registra recepción, entonces el ítem pasa a `received` con `received_at` registrado.
- [ ] Dado un ítem `received`, cuando el curador registra la verificación, entonces el ítem pasa a `verified`.
- [ ] Dado un convenio no formalizado, cuando se intenta registrar recepción, entonces el sistema lo rechaza.
- [ ] Dado un ítem `rejected`, cuando se intenta recibir, entonces el sistema lo rechaza.
- [ ] Dado un ítem recibido, cuando se consulta el detalle del convenio, entonces se muestra su estado y fecha de recepción.
- [ ] Dado un usuario sin rol Curador, cuando intenta registrar recepción, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- No existe caso de uso separado para la verificación (`verified`); se incluye como paso dentro de U29 según el diagrama de actividad y los estados de `loan_items`.
- El estado `in_transit` puede ser registrado por el Encargado de inventario en el tránsito de las obras (US-034/US-038); esta historia acepta recibir ítems desde `requested` o `in_transit`.
- Corresponde a UI-A13.





# US-031 — Registrar devolución de obras prestadas

**Historia:** Como **Curador**, quiero **registrar la devolución de cada obra prestada a su museo externo** para **actualizar el estado del préstamo y habilitar el cierre del convenio**.

## Precondiciones

- US-030 completada.
- Existe un convenio `formalized` con ítems recibidos/verificados.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_items`, `loan_agreements`.
- **Estados o campos clave:** `loan_items.status`: `received`/`verified` → `returned`; `returned_at` (timestamp con zona horaria) obligatorio y mayor o igual que `received_at`.
- **Reglas/invariantes:** solo se devuelve un ítem con `received_at` registrado; `returned_at >= received_at`; no se devuelve un ítem `requested`, `in_transit`, `rejected` o ya `returned`; el convenio debe estar `formalized` (no `closed`).

## Flujo principal

1. El curador abre el detalle del convenio `formalized` (UI-A13).
2. Selecciona un ítem en estado `received` o `verified`.
3. Registra la devolución; el sistema asigna `returned_at` y estado `returned`.
4. Repite el proceso para cada obra devuelta.
5. El detalle refleja el avance de devolución de los ítems.

## Flujos alternos / errores

- Si el ítem no fue recibido (`received_at` nulo), rechazar la devolución.
- Si `returned_at` es anterior a `received_at`, rechazar con validación.
- Si el convenio está cerrado o rechazado, impedir la devolución.
- Si el ítem ya está `returned`, impedir duplicar la devolución.

## Criterios de aceptación

- [ ] Dado un ítem `received` o `verified`, cuando el curador registra su devolución, entonces el estado pasa a `returned` y se guarda `returned_at`.
- [ ] Dado un ítem sin `received_at`, cuando se intenta devolver, entonces el sistema lo rechaza.
- [ ] Dada una fecha de devolución anterior a la recepción, cuando se intenta guardar, entonces se rechaza.
- [ ] Dado un ítem ya `returned`, cuando se intenta devolver nuevamente, entonces se rechaza.
- [ ] Dado un convenio `closed`, cuando se intenta devolver un ítem, entonces se rechaza.
- [ ] Dado un usuario sin rol Curador, cuando intenta registrar devolución, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema solo guarda la fecha de devolución; no registra condiciones de la obra al devolverla.
- Corresponde a UI-A13.





# US-032 — Cerrar convenio temporal

**Historia:** Como **Curador**, quiero **cerrar un convenio temporal cuando todas sus obras hayan sido devueltas** para **finalizar el préstamo y dejar el convenio en estado de solo consulta**.

## Precondiciones

- US-031 completada.
- Existe un convenio en estado `formalized`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`.
- **Estados o campos clave:** `loan_agreements.status`: `formalized` → `closed`; todos los `loan_items` deben estar en `returned`.
- **Reglas/invariantes:** solo se cierra un convenio `formalized`; todos los ítems deben estar `returned`; un convenio `closed` no admite acciones posteriores; un convenio `rejected` no se cierra; la operación es transaccional.

## Flujo principal

1. El curador abre el detalle de un convenio `formalized` (UI-A13).
2. Selecciona «Cerrar convenio».
3. El sistema verifica que todos los ítems estén en estado `returned`.
4. El curador confirma el cierre.
5. El sistema cambia el estado del convenio a `closed` y oculta acciones de modificación.

## Flujos alternos / errores

- Si existen ítems no devueltos, bloquear el cierre e indicar cuáles faltan.
- Si el convenio no está `formalized`, rechazar la acción.
- Si falla la actualización, mantener el convenio en `formalized`.
- Si el usuario no es Curador, denegar la acción.

## Criterios de aceptación

- [ ] Dado un convenio `formalized` con todos sus ítems en `returned`, cuando el curador confirma el cierre, entonces el convenio pasa a `closed`.
- [ ] Dado un convenio con al menos un ítem no devuelto, cuando se intenta cerrar, entonces el sistema lo bloquea indicando las obras pendientes.
- [ ] Dado un convenio en `requested`, `approved` o `rejected`, cuando se intenta cerrar, entonces se rechaza.
- [ ] Dado un convenio `closed`, cuando se consulta su detalle, entonces solo se permite lectura.
- [ ] Dado un usuario sin rol Curador, cuando intenta cerrar un convenio, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campo `closed_at`; la fecha de cierre no se persiste actualmente. Si se requiere, implicaría cambio de esquema.
- Corresponde a UI-A13 y al cierre del ciclo de U13.





# US-033 — Consultar convenios temporales

**Historia:** Como **Curador**, quiero **consultar el listado y el detalle de los convenios temporales con el estado de sus obras** para **hacer seguimiento a solicitudes, formalizaciones, recepciones, devoluciones y cierres**.

## Precondiciones

- US-027 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`, `external_museums`, `exhibitions`, `artworks`.
- **Estados o campos clave:** estados del convenio `requested`, `approved`, `rejected`, `formalized`, `closed`; estados de ítems `requested`, `in_transit`, `received`, `verified`, `returned`, `rejected`; fechas `start_date`, `end_date`, `signed_at`, `received_at`, `returned_at`.
- **Reglas/invariantes:** consulta de solo lectura; el curador ve todos los convenios; los estados se muestran con texto y color.

## Flujo principal

1. El curador accede a `/admin/convenios` (UI-A12).
2. El sistema lista los convenios con museo externo, exposición, fechas y estado.
3. El curador puede filtrar por estado, museo o exposición y buscar.
4. Selecciona un convenio para abrir su detalle (UI-A13).
5. El detalle muestra datos generales y la tabla de ítems con obra, estado y fechas de recepción/devolución.
6. Las acciones disponibles se muestran según el estado actual.

## Flujos alternos / errores

- Si no hay convenios, mostrar estado vacío.
- Si el convenio no existe, mostrar 404 o mensaje de no encontrado.
- Si la consulta falla, mostrar error comprensible.

## Criterios de aceptación

- [ ] Dado un curador autenticado, cuando abre `/admin/convenios`, entonces ve los convenios con su estado y datos principales.
- [ ] Dado un convenio existente, cuando el curador abre su detalle, entonces ve sus ítems con estado y fechas.
- [ ] Dado el listado, cuando el curador filtra por estado o museo, entonces solo ve los convenios que coinciden.
- [ ] Dado un convenio en estado `closed`, cuando se abre su detalle, entonces no muestra acciones de modificación.
- [ ] Dado un usuario sin rol Curador, cuando intenta consultar convenios, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Corresponde a UI-A12 y UI-A13.
- El estado de la obra en tránsito proviene de `loan_items.status`; no existe historial de cambios de estado.





# US-034 — Registrar obra en inventario y obras en tránsito

**Historia:** Como **Encargado de inventario**, quiero **registrar obras propias y prestadas indicando sus datos artísticos, valor, estado de conservación y ubicación, y registrar el tránsito de obras prestadas** para **mantener un inventario detallado y trazable de las obras del museo**.

## Precondiciones

- US-002, US-008, US-023 y US-024 completadas.
- Existen ubicaciones (`locations`) y museos externos (`external_museums`) cargados.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `external_museums`; `loan_items` para el tránsito de obras prestadas.
- **Estados o campos clave:** `artworks.location_id`, `owner_museum_id`, `name`, `type`, `author`, `conservation_status`, `creation_year`, `display_date`, `is_owned`, `insured_value`, `artistic_movement`; `loan_items.status` (`requested` → `in_transit`).
- **Reglas/invariantes:** `type` en `painting`, `sculpture`, `photography`; `creation_year` entre 1 y 9999; `insured_value >= 0`; regla de propiedad: obra propia (`is_owned = true`) tiene `owner_museum_id` nulo, obra prestada (`is_owned = false`) tiene museo propietario obligatorio; `location_id` obligatoria y existente; para marcar un ítem en tránsito, el convenio debe estar `formalized` y el ítem en `requested`.

## Flujo principal

1. El encargado accede a `/admin/obras` (UI-A14).
2. Consulta y selecciona una ubicación existente (U19), que puede ser sala o bóveda.
3. Indica si la obra es propia o prestada.
4. Si es prestada, selecciona el museo externo propietario.
5. Ingresa nombre, tipo, autor, corriente artística, año de creación, estado de conservación, valor asegurado y fecha de exhibición si aplica.
6. El sistema valida todas las reglas y guarda la obra en `artworks`.
7. Si la obra corresponde a un ítem de préstamo de un convenio formalizado, el encargado puede registrar su tránsito cambiando el ítem a `in_transit`.
8. La obra queda disponible para consulta, asignación a exposiciones y convenios.

## Flujos alternos / errores

- Si se marca obra propia con museo externo o prestada sin museo, rechazar con mensaje claro.
- Si el tipo no es válido, el año está fuera de rango o el valor asegurado es negativo, mostrar validación.
- Si la ubicación no existe, rechazar.
- Si no hay ubicaciones o museos externos, mostrar estado vacío con indicación de gestionarlos primero (para el museo externo, el Curador).
- Si el ítem de préstamo no está en `requested` o el convenio no está `formalized`, impedir el cambio a `in_transit`.
- Si el usuario no es Encargado de inventario, denegar la creación (el Curador solo consulta según su rol).

## Criterios de aceptación

- [ ] Dado un encargado autenticado y una ubicación existente, cuando registra una obra propia con datos válidos, entonces se crea en `artworks` con `owner_museum_id` nulo.
- [ ] Dado un encargado autenticado y un museo externo, cuando registra una obra prestada, entonces se crea con `is_owned = false` y el `owner_museum_id` seleccionado.
- [ ] Dado un intento de guardar una obra propia con museo externo o prestada sin museo, entonces el sistema lo rechaza.
- [ ] Dado un tipo, año o valor asegurado inválido, cuando se intenta guardar, entonces se rechaza con validación.
- [ ] Dado un ítem `requested` de un convenio `formalized`, cuando el encargado registra el tránsito, entonces el ítem pasa a `in_transit`.
- [ ] Dado un encargado autenticado, cuando consulta ubicaciones durante el registro, entonces puede seleccionar salas y bóvedas existentes.
- [ ] Dado un usuario sin rol Encargado de inventario, cuando intenta registrar una obra, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El nombre U34 «Registrar obras en tránsito» cubre el alta de obras del inventario y el paso a tránsito de obras prestadas; el diseño de interfaces lo refleja como «Gestión de obras».
- El paso a `in_transit` puede complementarse con US-038 para reubicar la obra; la asignación a exposición la realiza el Curador en US-026.
- No se guarda historial de ubicaciones de la obra; solo la ubicación actual.





# US-035 — Consultar obras

**Historia:** Como **Curador o Encargado de inventario**, quiero **buscar y consultar las obras del inventario con filtros y ver su detalle** para **encontrar obras para exposiciones, convenios o tareas de inventario**.

## Precondiciones

- US-008 y US-034 completadas.
- Existen obras registradas en `artworks`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `external_museums`, `exhibitions_artworks`, `loan_items`.
- **Estados o campos clave:** todos los campos de `artworks`; ubicación actual; museo propietario; exposiciones asociadas; estado en préstamo si aplica.
- **Reglas/invariantes:** consulta de solo lectura; ambos roles autorizados pueden ver todas las obras; las búsquedas y filtros no modifican datos.

## Flujo principal

1. El usuario accede a `/admin/obras` (UI-A14) o al selector de obras desde exposiciones/convenios (UI-A11/UI-A12).
2. El sistema lista las obras con nombre, autor, tipo, ubicación y condición de propia/prestada.
3. El usuario busca por nombre o autor y filtra por tipo, corriente artística, ubicación y propiedad.
4. Selecciona una obra para ver su detalle: datos artísticos, año, valor asegurado, estado de conservación, ubicación y museo propietario si aplica.
5. El detalle muestra exposiciones asociadas y, si está en préstamo, el convenio y estado del ítem.

## Flujos alternos / errores

- Si no hay resultados, mostrar estado vacío con opción de limpiar filtros.
- Si no existen obras, mostrar estado vacío y, para el encargado, acceso a registrar la primera obra.
- Si la obra solicitada no existe, informar que no está disponible.

## Criterios de aceptación

- [ ] Dado un encargado o curador autenticado, cuando abre el listado de obras, entonces ve las obras con su información principal.
- [ ] Dado el listado, cuando busca por nombre/autor o filtra por tipo, ubicación o propiedad, entonces solo ve las obras que coinciden.
- [ ] Dada una obra existente, cuando se abre su detalle, entonces se muestran todos sus datos artísticos, ubicación y propiedad.
- [ ] Dado un usuario con rol no autorizado (Operador o Guía), cuando intenta consultar obras, entonces se rechaza.
- [ ] Dada una obra asociada a una exposición, cuando se consulta su detalle, entonces se muestran las exposiciones asociadas.

## Notas / riesgos / decisiones pendientes

- U35 es un caso incluido en varias historias (U26, U33, U42/U34); esta historia lo define como funcionalidad consultable autónoma.
- El detalle de préstamo se apoya en `loan_items` sin exponer información de otros módulos no autorizada.





# US-036 — Actualizar obra

**Historia:** Como **Encargado de inventario**, quiero **editar los datos de una obra registrada** para **corregir o actualizar su información artística, de conservación, valor o ubicación**.

## Precondiciones

- US-035 completada; el usuario tiene rol `inventory_manager`.
- Existe la obra a actualizar.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `external_museums`.
- **Estados o campos clave:** todos los campos editables de `artworks`: nombre, tipo, autor, corriente artística, año, fecha de exhibición, estado de conservación, valor asegurado, ubicación, propiedad y museo propietario.
- **Reglas/invariantes:** se mantienen todas las validaciones de creación: tipo permitido, año 1–9999, valor asegurado ≥ 0, coherencia de propiedad con `owner_museum_id`, ubicación existente; no se puede dejar la obra sin ubicación.

## Flujo principal

1. El encargado localiza la obra desde el listado (US-035) y abre su detalle.
2. Selecciona «Editar».
3. El formulario se precarga con los datos actuales.
4. Modifica los campos deseados; si cambia la propiedad, el formulario condiciona la selección del museo externo.
5. El sistema valida todas las reglas.
6. Guarda los cambios y muestra confirmación y detalle actualizado.

## Flujos alternos / errores

- Si se viola la regla de propiedad (propia con museo o prestada sin museo), rechazar con validación.
- Si el tipo, año, valor o ubicación son inválidos, mostrar error por campo.
- Si la obra ya no existe, informar y volver al listado.
- Si el usuario no es Encargado de inventario, denegar la edición.

## Criterios de aceptación

- [ ] Dada una obra existente, cuando el encargado modifica datos válidos y guarda, entonces los cambios persisten y se muestran actualizados.
- [ ] Dado un cambio que viola la regla de propiedad, cuando se intenta guardar, entonces se rechaza.
- [ ] Dado un valor asegurado negativo o año fuera de rango, cuando se intenta guardar, entonces se rechaza.
- [ ] Dada una ubicación inexistente seleccionada, cuando se intenta guardar, entonces se rechaza.
- [ ] Dado un usuario sin rol Encargado de inventario, cuando intenta actualizar una obra, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Cambiar la ubicación desde esta pantalla y mediante US-038 (reubicación de obras en tránsito) debe ser coherente; US-038 se enfoca en obras prestadas en tránsito.
- No se guarda historial de cambios ni de ubicaciones anteriores.





# US-037 — Eliminar obra

**Historia:** Como **Encargado de inventario**, quiero **eliminar una obra del inventario cuando sea un registro erróneo y no esté referenciada por préstamos** para **mantener depurado el inventario sin romper datos relacionados**.

## Precondiciones

- US-035 completada; el usuario tiene rol `inventory_manager`.
- Existe la obra a eliminar.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `exhibitions_artworks`, `loan_items`.
- **Estados o campos clave:** `artworks.id`; referencias en `exhibitions_artworks` y `loan_items`.
- **Reglas/invariantes:** `loan_items.artwork_id` tiene `ON DELETE RESTRICT`, por lo que una obra incluida en préstamos no puede eliminarse; `exhibitions_artworks.artwork_id` tiene `ON DELETE CASCADE`, por lo que se eliminan las asignaciones a exposiciones; toda eliminación requiere confirmación explícita.

## Flujo principal

1. El encargado localiza la obra (US-035) y abre su detalle.
2. Selecciona «Eliminar».
3. El sistema muestra un diálogo de confirmación explicando la consecuencia (se quitarán sus asignaciones a exposiciones).
4. El encargado confirma.
5. El sistema intenta eliminar; si no hay préstamos asociados, elimina la obra y sus asociaciones a exposiciones.
6. Muestra confirmación y vuelve al listado.

## Flujos alternos / errores

- Si la obra está referenciada en `loan_items`, bloquear la eliminación y explicar que pertenece a un préstamo.
- Si el encargado cancela el diálogo, no realizar cambios.
- Si la obra ya no existe, informar y volver al listado.
- Si el usuario no es Encargado de inventario, denegar la acción.

## Criterios de aceptación

- [ ] Dada una obra sin ítems de préstamo, cuando el encargado confirma su eliminación, entonces la obra y sus asociaciones en `exhibitions_artworks` se eliminan.
- [ ] Dada una obra referenciada en `loan_items`, cuando se intenta eliminar, entonces el sistema lo bloquea mostrando el motivo.
- [ ] Dada la acción de eliminar, cuando el usuario cancela la confirmación, entonces la obra permanece sin cambios.
- [ ] Dado un usuario sin rol Encargado de inventario, cuando intenta eliminar una obra, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Al ser una acción destructiva, se debe documentar en la interfaz la consecuencia sobre exposiciones asociadas.
- Si se requiere conservar obras históricas, podría preferirse un borrado lógico, que no existe en el esquema actual.





# US-038 — Reubicar obras en tránsito

**Historia:** Como **Encargado de inventario**, quiero **cambiar la ubicación de las obras en tránsito seleccionando una sala o bóveda existente** para **asignarles su destino durante el préstamo y mantener actualizada su ubicación actual**.

## Precondiciones

- US-024, US-034 y US-035 completadas.
- Existen obras vinculadas a ítems de préstamo activos (no devueltos) y ubicaciones cargadas.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `loan_items`.
- **Estados o campos clave:** `artworks.location_id`; `loan_items.status` (`requested`, `in_transit`, `received`, `verified`); `locations.type` (`room`/`vault`).
- **Reglas/invariantes:** la nueva ubicación debe existir; la obra debe estar en tránsito (ítem de préstamo no `returned`/`rejected`) según el alcance de U38; se actualiza solo la ubicación actual de la obra, sin historial; el encargado consulta las ubicaciones disponibles (U19).

## Flujo principal

1. El encargado accede a `/admin/obras` o `/admin/ubicaciones` en la vista de reubicación (UI-A15).
2. El sistema lista las obras en tránsito (ítems de préstamo activos) con su ubicación actual.
3. El encargado selecciona una obra y una ubicación destino de las existentes (consulta U19).
4. El sistema valida que la ubicación exista y que la obra esté en tránsito.
5. Guarda la nueva `location_id` en `artworks` y muestra confirmación.
6. El listado y el detalle de la obra reflejan la nueva ubicación.

## Flujos alternos / errores

- Si la ubicación destino no existe, rechazar.
- Si la obra no está en tránsito o su ítem ya fue devuelto/rechazado, rechazar la reubicación.
- Si no hay obras en tránsito o no hay ubicaciones, mostrar estado vacío.
- Si el usuario no es Encargado de inventario, denegar la acción.

## Criterios de aceptación

- [ ] Dada una obra en tránsito y una ubicación existente, cuando el encargado la reubica, entonces `artworks.location_id` se actualiza a la ubicación destino.
- [ ] Dada una obra cuya participación en préstamo ya fue devuelta o rechazada, cuando se intenta reubicar en esta vista, entonces el sistema lo rechaza.
- [ ] Dada una ubicación inexistente, cuando se intenta reubicar, entonces se rechaza.
- [ ] Dada una reubicación exitosa, cuando se consulta la obra, entonces muestra la nueva ubicación.
- [ ] Dado un encargado autenticado, cuando consulta ubicaciones para reubicar, entonces ve solo ubicaciones existentes de tipo sala o bóveda.
- [ ] Dado un usuario sin rol Encargado de inventario, cuando intenta reubicar, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- No existe tabla de historial de movimientos; si se requiere trazabilidad de traslados, habría que ampliar el esquema.
- El criterio de «obra en tránsito» se deriva de `loan_items.status` (estados distintos de `returned` y `rejected`); confirmar si se restringe solo a `in_transit`/`received`.
- Corresponde a UI-A15 y al include U19.





# US-039 — Consultar visitas asignadas

**Historia:** Como **Guía**, quiero **consultar las visitas guiadas que tengo asignadas con su horario, cupo y reservas** para **planificar mi trabajo y saber cuándo debo atender cada visita**.

## Precondiciones

- US-008, US-022 y US-042 completadas.
- El usuario tiene rol `guide` y está vinculado a un registro en `guides` mediante `guides.user_id`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `schedules`, `guides`, `tickets`.
- **Estados o campos clave:** `tours.id`, `guide_id`, `schedule_id`, `max_capacity`; `schedules.day`, `start_time`, `end_time`; número de boletos reservados (`tickets.tour_id`).
- **Reglas/invariantes:** el guía solo ve los tours cuyo `guide_id` corresponde a su registro; no puede ver tours de otros guías; la consulta es de solo lectura; el cupo reservado se calcula contando boletos asociados al tour.

## Flujo principal

1. El guía inicia sesión y accede a `/admin/mis-visitas` (UI-A16).
2. El sistema identifica su `guide_id` a partir de `guides.user_id`.
3. Lista sus tours con día, hora de inicio y fin, cupo máximo y boletos reservados.
4. El guía selecciona una visita para ver su detalle.
5. El detalle muestra el horario, cupo, reservas y datos básicos de la visita.

## Flujos alternos / errores

- Si el usuario guía no tiene registro en `guides`, mostrar aviso de configuración y lista vacía.
- Si no tiene visitas asignadas, mostrar estado vacío.
- Si intenta acceder por URL a un tour de otro guía, denegar el acceso.
- Si la carga falla, mostrar mensaje comprensible.

## Criterios de aceptación

- [ ] Dado un guía autenticado con tours asignados, cuando abre `/admin/mis-visitas`, entonces ve solo sus tours con día, horario, cupo y reservas.
- [ ] Dado un tour asignado a otro guía, cuando se intenta consultar directamente, entonces se deniega el acceso.
- [ ] Dado un guía sin tours, cuando abre la pantalla, entonces ve un estado vacío claro.
- [ ] Dado un guía con una reserva creada por el operador o por el visitante, cuando consulta sus visitas, entonces la visita reservada está visible.
- [ ] Dado un usuario sin rol Guía, cuando intenta acceder a Mis visitas, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- En el esquema no existe fecha puntual para el tour; los bloques son semanales (`schedules.day`). Las visitas reservadas tienen `tickets.visit_date`.
- La notificación al guía (U51) se refleja como visibilidad de la visita; no hay bandeja de notificaciones en el esquema.
- Corresponde a UI-A16.





# US-040 — Gestionar idiomas de trabajo

**Historia:** Como **Guía**, quiero **consultar, añadir y eliminar los idiomas que domino** para **que las visitas guiadas solo se ofrezcan en idiomas que puedo atender**.

## Precondiciones

- US-002 y US-008 completadas.
- El usuario tiene rol `guide` y registro vinculado en `guides`; existe el catálogo de idiomas en `languages`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `guides`, `languages`, `guides_languages`.
- **Estados o campos clave:** `guides_languages.guide_id`, `language_id` (PK compuesta); idiomas disponibles en `languages`.
- **Reglas/invariantes:** el guía solo gestiona sus propios idiomas; una pareja guía-idioma no se repite (PK compuesta); el idioma debe existir en `languages`; no se crean idiomas nuevos desde esta pantalla.

## Flujo principal

1. El guía accede a `/admin/mis-idiomas` (UI-A17).
2. El sistema lista los idiomas que domina el guía (U40).
3. El guía selecciona «Añadir idioma» y elige uno del catálogo no asignado (U41).
4. El sistema valida y crea la fila en `guides_languages`.
5. El guía puede eliminar un idioma asignado (U42), confirmando la acción.
6. El sistema elimina la fila y actualiza el listado.

## Flujos alternos / errores

- Si el idioma ya está asignado, impedir duplicado con mensaje claro.
- Si el idioma no existe, rechazar.
- Si se intenta eliminar un idioma no asignado, informar que no está en la lista.
- Si el guía no tiene registro vinculado, mostrar aviso y no permitir modificaciones.
- Si el usuario no es Guía, denegar la gestión.

## Criterios de aceptación

- [ ] Dado un guía autenticado, cuando consulta `/admin/mis-idiomas`, entonces ve solo sus idiomas de trabajo.
- [ ] Dado un idioma del catálogo no asignado, cuando el guía lo añade, entonces se crea la fila en `guides_languages`.
- [ ] Dado un idioma ya asignado al guía, cuando intenta añadirlo de nuevo, entonces se rechaza sin duplicar.
- [ ] Dado un idioma asignado, cuando el guía confirma su eliminación, entonces la fila se elimina y deja de mostrarse.
- [ ] Dado un usuario sin rol Guía, cuando intenta acceder a Mis idiomas, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Eliminar un idioma no modifica tours ni reservas ya existentes; define si debe impedirse cuando existan reservas futuras asociadas a ese idioma (no hay relación directa en el esquema).
- El catálogo `languages` se carga por seed (US-002); no existe caso de uso para gestionarlo.
- Corresponde a UI-A17 y a los casos U40, U41 y U42.





# US-041 — Consultar bloques de trabajo

**Historia:** Como **Guía**, quiero **consultar los bloques de horario definidos y los bloques que ya tengo seleccionados** para **conocer mi disponibilidad y los bloques que puedo seleccionar como trabajo**.

## Precondiciones

- US-008 y US-021 completadas.
- Existen horarios definidos en `schedules`; el usuario tiene rol `guide` y registro en `guides`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `schedules`, `tours`, `guides`.
- **Estados o campos clave:** `schedules.day` (1–7), `start_time`, `end_time`; `tours.guide_id`, `schedule_id`, `max_capacity`.
- **Reglas/invariantes:** el guía ve todos los bloques disponibles y marca cuáles ya tiene seleccionados; solo puede consultar sus propios tours; la consulta es de solo lectura; no modifica `schedules`.

## Flujo principal

1. El guía accede a `/admin/mi-horario` (UI-A18).
2. El sistema lista los bloques semanales de `schedules` con día y horas.
3. Para cada bloque indica si el guía ya lo tiene seleccionado como tour y, si aplica, su cupo.
4. El guía puede filtrar por día o ver solo sus bloques seleccionados.
5. El detalle muestra la información del bloque y su estado.

## Flujos alternos / errores

- Si no existen horarios definidos, mostrar estado vacío indicando que el operador debe crearlos.
- Si el guía no tiene bloques seleccionados, mostrar la lista de disponibles con estado «sin seleccionar».
- Si falla la carga, mostrar mensaje comprensible.

## Criterios de aceptación

- [ ] Dado un guía autenticado y horarios definidos, cuando abre `/admin/mi-horario`, entonces ve todos los bloques con día, hora de inicio y fin.
- [ ] Dado un guía con bloques seleccionados, cuando consulta, entonces esos bloques aparecen marcados como seleccionados con su cupo.
- [ ] Dado un bloque no seleccionado por el guía, cuando consulta, entonces aparece disponible para seleccionar.
- [ ] Dado un usuario sin rol Guía, cuando intenta consultar bloques de trabajo, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- La pantalla UI-A18 sirve tanto para consulta (U43) como para selección (U44/US-042); el diseño de interfaces debe reflejar ambas operaciones.
- Los bloques de `schedules` son semanales recurrentes, no fechas específicas.





# US-042 — Seleccionar bloques de trabajo

**Historia:** Como **Guía**, quiero **seleccionar bloques de los horarios ya definidos e indicar el cupo máximo para crear mis tours** para **definir los bloques de trabajo que atenderé como guía**.

## Precondiciones

- US-008, US-020 y US-021 completadas.
- El usuario tiene rol `guide` con registro en `guides` vinculado por `guides.user_id`.
- Existen horarios definidos en `schedules`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `schedules`, `guides`.
- **Estados o campos clave:** `tours.guide_id` (guía autenticado), `tours.schedule_id`, `tours.max_capacity`; `schedules.day`, `start_time`, `end_time`.
- **Reglas/invariantes:** `max_capacity > 0`; no puede repetirse `(guide_id, schedule_id)` (`uq_tours_guide_schedule`); el `schedule_id` debe existir; el guía no crea ni modifica `schedules`; el `guide_id` se toma del usuario autenticado, nunca de un campo manipulable; los horarios son bloques semanales.

## Flujo principal

1. El guía accede a `/admin/mi-horario` (UI-A18).
2. El sistema muestra los `schedules` definidos, marcando los que el guía ya tiene seleccionados y los disponibles.
3. El guía selecciona uno o más bloques disponibles.
4. Para cada bloque seleccionado, ingresa el cupo máximo (`max_capacity`).
5. El sistema valida que cada schedule exista, que el cupo sea mayor que cero y que no exista ya un tour del guía para ese schedule.
6. El sistema crea los registros en `tours` con `guide_id` del guía autenticado, `schedule_id` y `max_capacity`.
7. Se muestra confirmación y el listado actualizado; los tours quedan visibles también en «Mis visitas».

## Flujos alternos / errores

- Si el guía ya tiene un tour para el bloque elegido, impedir duplicado con mensaje claro.
- Si el cupo es menor o igual a cero o no es numérico, mostrar validación y no guardar.
- Si el bloque/horario ya no existe, rechazar la selección.
- Si no hay bloques disponibles (todos seleccionados o sin schedules), mostrar estado vacío.
- Si falla la creación de uno de varios bloques, no dejar registros parciales (transacción) o informar claramente.
- Si un usuario no guía intenta invocar la acción, rechazar.

## Criterios de aceptación

- [ ] Dado un guía autenticado y un bloque de `schedules` no seleccionado, cuando elige el bloque e ingresa un cupo > 0, entonces se crea un `tour` con su `guide_id`, `schedule_id` y `max_capacity`.
- [ ] Dado un guía que ya tiene un tour para un bloque, cuando intenta seleccionarlo de nuevo, entonces el sistema lo rechaza sin duplicar `(guide_id, schedule_id)`.
- [ ] Dado un cupo menor o igual a cero, cuando intenta guardar la selección, entonces se rechaza con validación.
- [ ] Dado un bloque seleccionado por el guía, cuando consulta «Mis bloques de trabajo», entonces aparece marcado con su cupo.
- [ ] Dado un tour creado por el guía, cuando el operador o el visitante consultan tours, entonces está disponible para programación/reserva.
- [ ] Dado un usuario con rol distinto de Guía, cuando intenta seleccionar bloques, entonces se rechaza.
- [ ] Dado el proceso de selección, cuando se verifica la tabla `schedules`, entonces ningún horario fue modificado.

## Notas / riesgos / decisiones pendientes

- El cupo máximo lo indica el guía al seleccionar el bloque, según decisión de producto.
- No hay caso de uso para editar o eliminar un tour seleccionado por el guía; si se requiere, debe definirse aparte.
- Corresponde a UI-A18; el diseño de interfaces debe actualizarse para incluir la operación de selección (U44).



