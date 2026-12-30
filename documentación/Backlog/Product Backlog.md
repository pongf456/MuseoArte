---
tipo: product-backlog
sistema: MuseoArte
fecha_creacion: 2026-12-29
metodologia: Scrum (backlog, historias de usuario, MoSCoW)
---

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

| ID | Historia | Épica | Rol | Casos de uso | Prioridad | Est. | Dependencias |
|---|---|---|---|---|---:|---:|---|
| [[US-001 Configurar proyecto base\|US-001]] | Configurar proyecto base | E01 | Equipo de desarrollo | — | Must | 3 | — |
| [[US-002 Crear esquema migraciones y seed inicial\|US-002]] | Crear esquema, migraciones y seed inicial | E01 | Equipo de desarrollo | — | Must | 5 | US-001 |
| [[US-003 Configurar Docker Compose y publicacion\|US-003]] | Configurar Docker Compose y publicación | E01 | Equipo de desarrollo | — | Should | 3 | US-001, US-002 |
| [[US-004 Definir tokens visuales y componentes base\|US-004]] | Definir tokens visuales y componentes base | E01 | Equipo de desarrollo | — | Must | 3 | US-001 |
| [[US-005 Construir layout y panel inicial del backoffice\|US-005]] | Construir layout y panel inicial del backoffice | E01 | Usuario del sistema | — | Must | 3 | US-004 |
| [[US-006 Implementar pasarela de pago simulada\|US-006]] | Implementar pasarela de pago simulada | E01 | Equipo de desarrollo | — | Must | 3 | US-001 |
| [[US-007 Generar y verificar serial firmado y codigo QR\|US-007]] | Generar y verificar serial firmado y código QR | E01 | Sistema | — | Must | 5 | US-002 |
| [[US-008 Iniciar sesion\|US-008]] | Iniciar sesión | E02 | Usuario del sistema (Operador, Curador, Encargado de inventario, Guía) | U01 | Must | 3 | US-002, US-004, US-005 |
| [[US-009 Cerrar sesion y autorizacion por rol\|US-009]] | Cerrar sesión y autorización por rol | E02 | Usuario del sistema | U01 | Must | 3 | US-008 |
| [[US-010 Consultar inicio e informacion del museo\|US-010]] | Consultar inicio e información del museo | E03 | Visitante | — (UI-P01) | Should | 2 | US-002, US-004 |
| [[US-011 Consultar catalogo de exposiciones\|US-011]] | Consultar catálogo de exposiciones | E03 | Visitante | — (UI-P02) | Must | 3 | US-002, US-004 |
| [[US-012 Consultar detalle de exposicion\|US-012]] | Consultar detalle de exposición | E03 | Visitante | — (UI-P03) | Must | 3 | US-011 |
| [[US-013 Comprar entrada en linea\|US-013]] | Comprar entrada en línea | E04 | Visitante | U02, U45, U46, U47, U48, U49 | Must | 8 | US-006, US-007, US-011, US-012 |
| [[US-014 Reservar visita guiada en linea\|US-014]] | Reservar visita guiada en línea | E04 | Visitante | U03, U46, U47, U48, U49, U50, U51 | Must | 8 | US-006, US-007, US-012, US-020, US-021, US-022, US-042 |
| [[US-015 Consultar reserva o boleto\|US-015]] | Consultar reserva o boleto | E04 | Visitante / Operador | U52 | Must | 3 | US-007, US-013, US-014 |
| [[US-016 Cancelar reserva de visita guiada\|US-016]] | Cancelar reserva de visita guiada | E04 | Visitante / Operador | U04, U51, U52 | Should | 3 | US-014, US-015 |
| [[US-017 Vender entrada en taquilla\|US-017]] | Vender entrada en taquilla | E05 | Operador | U05, U45, U46, U47, U48, U49 | Must | 8 | US-006, US-007, US-008, US-012, US-013 |
| [[US-018 Registrar reserva de visita guiada en taquilla\|US-018]] | Registrar reserva de visita guiada en taquilla | E05 | Operador | U06, U46, U47, U48, U49, U50, U51, U52 | Must | 8 | US-006, US-007, US-008, US-014 |
| [[US-019 Validar ticket\|US-019]] | Validar ticket | E05 | Operador | U49 | Must | 3 | US-007, US-008, US-013, US-017 |
| [[US-020 Gestionar guias\|US-020]] | Gestionar guías | E05 | Operador | U08, U53, U55 | Must | 5 | US-002, US-008 |
| [[US-021 Gestionar horarios\|US-021]] | Gestionar horarios | E05 | Operador | U09, U54 | Must | 3 | US-008 |
| [[US-022 Programar visita guiada y notificar al guia\|US-022]] | Programar visita guiada y notificar al guía | E05 | Operador | U07, U51, U53, U54 | Must | 5 | US-008, US-020, US-021 |
| [[US-023 Gestionar museos externos\|US-023]] | Gestionar museos externos | E06 | Curador | U10, U14, U15, U16, U17 | Must | 3 | US-008 |
| [[US-024 Gestionar ubicaciones\|US-024]] | Gestionar ubicaciones | E06 | Curador | U11, U18, U19, U20, U21 | Must | 3 | US-008 |
| [[US-025 Gestionar exposiciones\|US-025]] | Gestionar exposiciones | E06 | Curador | U12, U22, U23, U24, U25 | Must | 5 | US-008 |
| [[US-026 Asignar obras a exposicion\|US-026]] | Asignar obras a exposición | E06 | Curador | U33, U23, U35 | Must | 5 | US-025, US-035 |
| [[US-027 Solicitar prestamo de obras\|US-027]] | Solicitar préstamo de obras | E07 | Curador | U13, U26, U15, U23, U35 | Must | 5 | US-023, US-025, US-035 |
| [[US-028 Registrar respuesta de solicitud de prestamo\|US-028]] | Registrar respuesta de solicitud de préstamo | E07 | Curador | U13, U27 | Must | 3 | US-027 |
| [[US-029 Formalizar convenio temporal\|US-029]] | Formalizar convenio temporal | E07 | Curador | U13, U28 | Must | 3 | US-028 |
| [[US-030 Registrar recepcion de obras prestadas\|US-030]] | Registrar recepción de obras prestadas | E07 | Curador | U13, U29 | Must | 5 | US-029, US-034, US-035 |
| [[US-031 Registrar devolucion de obras prestadas\|US-031]] | Registrar devolución de obras prestadas | E07 | Curador | U13, U30 | Must | 5 | US-030 |
| [[US-032 Cerrar convenio temporal\|US-032]] | Cerrar convenio temporal | E07 | Curador | U13, U31 | Must | 3 | US-031 |
| [[US-033 Consultar convenios temporales\|US-033]] | Consultar convenios temporales | E07 | Curador | U13, U32 | Must | 3 | US-027 |
| [[US-034 Registrar obra en inventario y obras en transito\|US-034]] | Registrar obra en inventario y obras en tránsito | E08 | Encargado de inventario | U34, U19 | Must | 5 | US-002, US-008, US-023, US-024 |
| [[US-035 Consultar obras\|US-035]] | Consultar obras | E08 | Curador / Encargado de inventario | U35 | Must | 3 | US-008, US-034 |
| [[US-036 Actualizar obra\|US-036]] | Actualizar obra | E08 | Encargado de inventario | U36 | Must | 3 | US-035 |
| [[US-037 Eliminar obra\|US-037]] | Eliminar obra | E08 | Encargado de inventario | U37 | Should | 3 | US-035 |
| [[US-038 Reubicar obras en transito\|US-038]] | Reubicar obras en tránsito | E08 | Encargado de inventario | U38, U19 | Must | 3 | US-024, US-034, US-035 |
| [[US-039 Consultar visitas asignadas\|US-039]] | Consultar visitas asignadas | E09 | Guía | U39 | Must | 3 | US-008, US-022, US-042 |
| [[US-040 Gestionar idiomas de trabajo\|US-040]] | Gestionar idiomas de trabajo | E09 | Guía | U40, U41, U42 | Should | 3 | US-002, US-008 |
| [[US-041 Consultar bloques de trabajo\|US-041]] | Consultar bloques de trabajo | E09 | Guía | U43 | Should | 2 | US-008, US-021 |
| [[US-042 Seleccionar bloques de trabajo\|US-042]] | Seleccionar bloques de trabajo | E09 | Guía | U44 | Must | 5 | US-008, US-020, US-021 |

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

## Decisiones y riesgos

- **Gestión de usuarios (limitación vigente):** no existe caso de uso para crear o administrar `users`; los usuarios internos se provisionan por seed o administración de base de datos.
- **Cancelación de reservas (U04, implementada en US-016):** `tickets` no tiene estado/fecha de cancelación; se elimina la fila del boleto (libera el cupo automáticamente), bloqueando la cancelación si la visita ya ocurrió (`visit_date < hoy`). El borrado se reclama de forma atómica (condicional `DELETE ... RETURNING`) y el reembolso simulado se realiza solo tras una reclamación exitosa para evitar dobles reembolsos concurrentes; si el reembolso fallara tras el borrado, la reserva queda cancelada y se informa al visitante. No se conserva historial de la reserva cancelada.
- **Cancelación de exposiciones (U25, implementada en US-025):** `exhibitions` no tiene estado «cancelada»; se modela como eliminación bloqueada por FK `RESTRICT` de `tickets` y `loan_agreements`.
- **Notificación al guía (U51, implementada como visibilidad en US-039):** no existe tabla de notificaciones ni servicio de correo en el stack; se resuelve con la visibilidad de las reservas en «Mis visitas». No hay correo externo.
- **Validación de ticket (U49, decisión vigente):** `tickets` no tiene campo de estado de validación; la validación verifica autenticidad y coincidencia. Si se requiere marcar como usado, ampliar esquema.
- **Serial firmado y QR (decisión vigente):** secreto `TICKET_SIGNING_SECRET`; su rotación invalida QR previos. Los boletos no deben editarse tras emitirse.
- **Verificación de obras prestadas (implementada en US-030):** el estado `verified` de `loan_items` no tiene caso de uso propio; se incluye en la recepción (US-030).
- **Historial de ubicaciones (limitación vigente):** solo se guarda la ubicación actual de la obra; no hay trazabilidad de movimientos.
- **Horarios duplicados (decisión vigente):** `schedules` no tiene restricción única de día/hora; la aplicación valida las reglas de dominio al crear cada horario.
- **Eliminación de idioma del guía (decisión vigente, US-040):** no se valida impacto en tours/reservas existentes.
- **Obra en tránsito (resuelto en US-038):** se considera en tránsito toda obra con al menos un ítem de préstamo activo (`requested`, `in_transit`, `received`, `verified`); una obra con varios ítems activos aparece una sola vez y la reubicación no cambia el estado del ítem.
- **Filtros de bloques del guía (decisión vigente, US-041):** los filtros por día y solo seleccionados son de cliente y no persisten en la URL; el listado de `schedules` se carga completo para el guía.
