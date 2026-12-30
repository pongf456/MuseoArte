---
tipo: historia-de-usuario
id: US-042
epica: "E09 — Portal del guía"
rol: Guía
casos_de_uso: [U44]
prioridad: Must
justificacion_prioridad: "Permite al guía autoseleccionar sus bloques de trabajo a partir de horarios ya definidos por el operador, creando los tours con su cupo."
estimacion: 5
dependencias: [US-008, US-020, US-021]
estado: Completada
sprint: 3
creada: 2026-12-29
---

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
