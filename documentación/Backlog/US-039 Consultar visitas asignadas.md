---
tipo: historia-de-usuario
id: US-039
epica: "E09 — Portal del guía"
rol: Guía
casos_de_uso: [U39]
prioridad: Must
justificacion_prioridad: "El guía necesita conocer las visitas y bloques que le fueron asignados para organizar su trabajo."
estimacion: 3
dependencias: [US-008, US-022, US-042]
estado: Completada
sprint: 7
creada: 2026-12-29
---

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

- [x] Dado un guía autenticado con tours asignados, cuando abre `/admin/mis-visitas`, entonces ve solo sus tours con día, horario, cupo y reservas.
- [x] Dado un tour asignado a otro guía, cuando se intenta consultar directamente, entonces se deniega el acceso.
- [x] Dado un guía sin tours, cuando abre la pantalla, entonces ve un estado vacío claro.
- [x] Dado un guía con una reserva creada por el operador o por el visitante, cuando consulta sus visitas, entonces la visita reservada está visible.
- [x] Dado un usuario sin rol Guía, cuando intenta acceder a Mis visitas, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- En el esquema no existe fecha puntual para el tour; los bloques son semanales (`schedules.day`). Las visitas reservadas tienen `tickets.visit_date`.
- La notificación al guía (U51) se refleja como visibilidad de la visita; no hay bandeja de notificaciones en el esquema.
- Implementada en `/admin/mis-visitas` (listado con cupo máximo y conteo de `tickets` por `tour_id`, aviso cuando el usuario no tiene registro en `guides`) y detalle `/admin/mis-visitas/[id]` con horario, cupo, reservas y datos básicos; tours ajenos, inexistentes o ids inválidos devuelven 404; solo rol `guide`.
- Corresponde a UI-A16.
