---
tipo: historia-de-usuario
id: US-041
epica: "E09 — Portal del guía"
rol: Guía
casos_de_uso: [U43]
prioridad: Should
justificacion_prioridad: "Permite al guía visualizar los bloques disponibles y los que ya tiene asignados; complementa la selección de bloques."
estimacion: 2
dependencias: [US-008, US-021]
estado: Completada
sprint: 7
creada: 2026-12-29
---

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

- [x] Dado un guía autenticado y horarios definidos, cuando abre `/admin/mi-horario`, entonces ve todos los bloques con día, hora de inicio y fin.
- [x] Dado un guía con bloques seleccionados, cuando consulta, entonces esos bloques aparecen marcados como seleccionados con su cupo.
- [x] Dado un bloque no seleccionado por el guía, cuando consulta, entonces aparece disponible para seleccionar.
- [x] Dado un usuario sin rol Guía, cuando intenta consultar bloques de trabajo, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- La pantalla UI-A18 sirve tanto para consulta (U43) como para selección (U44/US-042); el diseño de interfaces debe reflejar ambas operaciones.
- Los bloques de `schedules` son semanales recurrentes, no fechas específicas.
- Implementada en `/admin/mi-horario`: bloques con día/horas y estado explícito (seleccionado con cupo o «Sin seleccionar»), filtros de cliente por día y «Solo mis bloques seleccionados» con estados vacíos diferenciados (sin horarios definidos, sin seleccionados, filtro sin resultados). El filtro no persiste en URL; no modifica el flujo de selección de US-042.
