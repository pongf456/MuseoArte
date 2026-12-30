---
tipo: historia-de-usuario
id: US-033
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U32]
prioridad: Must
justificacion_prioridad: "Permite dar seguimiento a los convenios y consultar el estado de las obras prestadas durante todo su ciclo."
estimacion: 3
dependencias: [US-027]
estado: Completada
sprint: 6
creada: 2026-12-29
---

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

- [x] Dado un curador autenticado, cuando abre `/admin/convenios`, entonces ve los convenios con su estado y datos principales.
- [x] Dado un convenio existente, cuando el curador abre su detalle, entonces ve sus ítems con estado y fechas.
- [x] Dado el listado, cuando el curador filtra por estado o museo, entonces solo ve los convenios que coinciden.
- [x] Dado un convenio en estado `closed`, cuando se abre su detalle, entonces no muestra acciones de modificación.
- [x] Dado un usuario sin rol Curador, cuando intenta consultar convenios, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Corresponde a UI-A12 y UI-A13.
- El estado de la obra en tránsito proviene de `loan_items.status`; no existe historial de cambios de estado.
