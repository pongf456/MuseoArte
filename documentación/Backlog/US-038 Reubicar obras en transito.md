---
tipo: historia-de-usuario
id: US-038
epica: "E08 — Inventario de obras"
rol: Encargado de inventario
casos_de_uso: [U38, U19]
prioridad: Must
justificacion_prioridad: "Las obras prestadas en tránsito o recepcionadas deben poder reubicarse entre salas/bóvedas para exhibirse o resguardarse."
estimacion: 3
dependencias: [US-024, US-034, US-035]
estado: Completada
sprint: 7
creada: 2026-12-29
---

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

- [x] Dada una obra en tránsito y una ubicación existente, cuando el encargado la reubica, entonces `artworks.location_id` se actualiza a la ubicación destino.
- [x] Dada una obra cuya participación en préstamo ya fue devuelta o rechazada, cuando se intenta reubicar en esta vista, entonces el sistema lo rechaza.
- [x] Dada una ubicación inexistente, cuando se intenta reubicar, entonces se rechaza.
- [x] Dada una reubicación exitosa, cuando se consulta la obra, entonces muestra la nueva ubicación.
- [x] Dado un encargado autenticado, cuando consulta ubicaciones para reubicar, entonces ve solo ubicaciones existentes de tipo sala o bóveda.
- [x] Dado un usuario sin rol Encargado de inventario, cuando intenta reubicar, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- No existe tabla de historial de movimientos; si se requiere trazabilidad de traslados, habría que ampliar el esquema.
- El criterio de «obra en tránsito» se deriva de `loan_items.status` activo (`requested`, `in_transit`, `received`, `verified`); una obra con al menos un ítem activo aparece una sola vez.
- Implementada en `/admin/obras/reubicar` (solo `inventory_manager`, entrada «Reubicar obras» en la navegación); revalida `/admin/obras`, `/admin/obras/[id]`, `/admin/obras/reubicar`, `/admin/ubicaciones`, `/admin/exposiciones` y el detalle de exposición.
- Corresponde a UI-A15 y al include U19.
