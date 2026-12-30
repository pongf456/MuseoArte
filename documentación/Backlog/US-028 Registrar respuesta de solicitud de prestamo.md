---
tipo: historia-de-usuario
id: US-028
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U27]
prioridad: Must
justificacion_prioridad: "El convenio no puede avanzar sin registrar si el museo externo aprueba o rechaza la solicitud."
estimacion: 3
dependencias: [US-027]
estado: Completada
sprint: 6
creada: 2026-12-29
---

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

- [x] Dado un convenio `requested`, cuando el curador registra aprobación, entonces el convenio pasa a `approved` y sus ítems siguen en `requested`.
- [x] Dado un convenio `requested`, cuando el curador registra rechazo, entonces el convenio y todos sus ítems pasan a `rejected`.
- [x] Dado un convenio en `approved`, `rejected`, `formalized` o `closed`, cuando se intenta registrar respuesta, entonces el sistema lo rechaza.
- [x] Dado un convenio rechazado, cuando se consulta su detalle, entonces no se ofrecen acciones posteriores.
- [x] Dado un rechazo, cuando se consultan los ítems, entonces todos aparecen como `rejected`.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campos para fecha de respuesta ni observaciones del museo externo; no se persisten en esta historia.
- No se contempla rechazo parcial de obras, conforme al supuesto de alcance del diagrama de actividad.
- Corresponde a UI-A13.
