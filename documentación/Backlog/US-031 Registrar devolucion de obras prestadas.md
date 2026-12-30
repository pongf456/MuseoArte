---
tipo: historia-de-usuario
id: US-031
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U30]
prioridad: Must
justificacion_prioridad: "Cierra el ciclo físico del préstamo y es requisito para poder cerrar el convenio temporal."
estimacion: 5
dependencias: [US-030]
estado: Completada
sprint: 6
creada: 2026-12-29
---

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

- [x] Dado un ítem `received` o `verified`, cuando el curador registra su devolución, entonces el estado pasa a `returned` y se guarda `returned_at`.
- [x] Dado un ítem sin `received_at`, cuando se intenta devolver, entonces el sistema lo rechaza.
- [x] Dada una fecha de devolución anterior a la recepción, cuando se intenta guardar, entonces se rechaza.
- [x] Dado un ítem ya `returned`, cuando se intenta devolver nuevamente, entonces se rechaza.
- [x] Dado un convenio `closed`, cuando se intenta devolver un ítem, entonces se rechaza.
- [x] Dado un usuario sin rol Curador, cuando intenta registrar devolución, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema solo guarda la fecha de devolución; no registra condiciones de la obra al devolverla.
- Corresponde a UI-A13.
