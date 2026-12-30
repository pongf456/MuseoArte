---
tipo: historia-de-usuario
id: US-032
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U31]
prioridad: Must
justificacion_prioridad: "Finaliza formalmente el préstamo y deja el convenio en estado de solo consulta."
estimacion: 3
dependencias: [US-031]
estado: Completada
sprint: 6
creada: 2026-12-29
---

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

- [x] Dado un convenio `formalized` con todos sus ítems en `returned`, cuando el curador confirma el cierre, entonces el convenio pasa a `closed`.
- [x] Dado un convenio con al menos un ítem no devuelto, cuando se intenta cerrar, entonces el sistema lo bloquea indicando las obras pendientes.
- [x] Dado un convenio en `requested`, `approved` o `rejected`, cuando se intenta cerrar, entonces se rechaza.
- [x] Dado un convenio `closed`, cuando se consulta su detalle, entonces solo se permite lectura.
- [x] Dado un usuario sin rol Curador, cuando intenta cerrar un convenio, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campo `closed_at`; la fecha de cierre no se persiste actualmente. Si se requiere, implicaría cambio de esquema.
- Corresponde a UI-A13 y al cierre del ciclo de U13.
