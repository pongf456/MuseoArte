---
tipo: historia-de-usuario
id: US-027
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U26, U15, U23, U35]
prioridad: Must
justificacion_prioridad: "Inicia el ciclo de convenios temporales, requisito para exhibir obras prestadas por otros museos."
estimacion: 5
dependencias: [US-023, US-025, US-035]
estado: Completada
sprint: 6
creada: 2026-12-29
---

# US-027 — Solicitar préstamo de obras

**Historia:** Como **Curador**, quiero **crear solicitudes de préstamo de obras a un museo externo para una exposición temporal** para **iniciar un convenio que permita incorporar obras prestadas a la exposición**.

## Precondiciones

- US-023, US-025 y US-035 completadas.
- Existen museo externo, exposición y obras registradas.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`, `external_museums`, `exhibitions`, `artworks`.
- **Estados o campos clave:** `loan_agreements.status` inicia en `requested`, `start_date`, `end_date`, `signed_at` nulo; `loan_items.status` inicia en `requested`, `received_at` y `returned_at` nulos.
- **Reglas/invariantes:** `end_date > start_date`; un convenio por combinación `(exhibition_id, external_museum_id)` (`uq_loan_agreements_exhibition_museum`); al menos una obra solicitada; obras y referencias existentes; sin duplicar `(loan_agreement_id, artwork_id)`; la exposición debería ser temporal (regla de negocio a validar en aplicación).

## Flujo principal

1. El curador accede a `/admin/convenios` (UI-A12) y elige «Nueva solicitud».
2. Consulta y selecciona el museo externo (U15).
3. Consulta y selecciona la exposición temporal (U23).
4. Ingresa fecha de inicio y fin del préstamo.
5. Consulta obras (U35) y selecciona las obras incluidas.
6. El sistema valida fechas, unicidad exposición–museo, referencias y obras seleccionadas.
7. Guarda el convenio en estado `requested` y cada ítem en estado `requested`.
8. Muestra el detalle del convenio con sus ítems.

## Flujos alternos / errores

- Si `end_date <= start_date`, rechazar con validación.
- Si ya existe un convenio para la misma exposición y museo, rechazar con mensaje claro.
- Si no se selecciona al menos una obra, rechazar o impedir guardar.
- Si el museo, la exposición o alguna obra no existen, rechazar.
- Si la exposición no es temporal, advertir/rechazar según regla de negocio acordada.

## Criterios de aceptación

- [x] Dados museo, exposición, fechas válidas y al menos una obra, cuando el curador guarda la solicitud, entonces se crea `loan_agreements` en `requested` con sus `loan_items` en `requested`.
- [x] Dado un convenio ya existente para la misma exposición y museo, cuando se intenta crear otro, entonces el sistema lo rechaza.
- [x] Dadas fechas con `end_date <= start_date`, cuando se intenta guardar, entonces se rechaza.
- [x] Dado un convenio creado, cuando el curador abre su detalle, entonces ve museo, exposición, fechas y obras solicitadas.
- [x] Dado un usuario sin rol Curador, cuando intenta solicitar préstamos, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema no restringe que la exposición sea temporal ni que las obras pertenezcan al museo externo; se recomienda validarlo en la capa de aplicación.
- Decisión implementada (sprint 6): se rechaza la solicitud si la exposición no es temporal y se exige que cada obra seleccionada sea prestada (`is_owned = false`) y pertenezca al museo externo elegido.
- `signed_at` permanece nulo hasta formalizar (US-029).
- Corresponde a UI-A12 y a los includes U15, U23 y U35.
