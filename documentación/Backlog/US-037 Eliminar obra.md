---
tipo: historia-de-usuario
id: US-037
epica: "E08 — Inventario de obras"
rol: Encargado de inventario
casos_de_uso: [U37]
prioridad: Should
justificacion_prioridad: "Permite depurar registros erróneos del inventario, pero debe estar restringida para no perder trazabilidad de obras en préstamo o exposiciones."
estimacion: 3
dependencias: [US-035]
estado: Completada
sprint: 7
creada: 2026-12-29
---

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

- [x] Dada una obra sin ítems de préstamo, cuando el encargado confirma su eliminación, entonces la obra y sus asociaciones en `exhibitions_artworks` se eliminan.
- [x] Dada una obra referenciada en `loan_items`, cuando se intenta eliminar, entonces el sistema lo bloquea mostrando el motivo.
- [x] Dada la acción de eliminar, cuando el usuario cancela la confirmación, entonces la obra permanece sin cambios.
- [x] Dado un usuario sin rol Encargado de inventario, cuando intenta eliminar una obra, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Al ser una acción destructiva, se debe documentar en la interfaz la consecuencia sobre exposiciones asociadas.
- Si se requiere conservar obras históricas, podría preferirse un borrado lógico, que no existe en el esquema actual.
