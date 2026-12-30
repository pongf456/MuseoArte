---
tipo: historia-de-usuario
id: US-029
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U28]
prioridad: Must
justificacion_prioridad: "La formalización habilita el tránsito y recepción de las obras prestadas."
estimacion: 3
dependencias: [US-028]
estado: Completada
sprint: 6
creada: 2026-12-29
---

# US-029 — Formalizar convenio temporal

**Historia:** Como **Curador**, quiero **formalizar un convenio aprobado registrando la fecha de firma** para **habilitar la recepción y el tránsito de las obras prestadas**.

## Precondiciones

- US-028 completada.
- Existe un convenio en estado `approved`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_agreements`, `loan_items`.
- **Estados o campos clave:** `loan_agreements.status`: `approved` → `formalized`; `loan_agreements.signed_at` = fecha de firma.
- **Reglas/invariantes:** solo se formaliza un convenio en estado `approved`; la fecha de firma (`signed_at`) es obligatoria al formalizar; si faltan condiciones, el convenio permanece en `approved`; los ítems no cambian de estado en este paso.

## Flujo principal

1. El curador abre el detalle de un convenio `approved` (UI-A13).
2. Selecciona «Formalizar convenio».
3. Ingresa la fecha de firma.
4. El sistema valida estado `approved` y fecha válida.
5. Al confirmar, actualiza el convenio a `formalized` y guarda `signed_at`.
6. Muestra el detalle actualizado y habilita las acciones de recepción.

## Flujos alternos / errores

- Si el convenio no está `approved`, rechazar la formalización y explicar el estado.
- Si falta la fecha de firma o tiene formato inválido, mostrar validación y mantener el estado `approved`.
- Si falla la actualización, mantener el convenio en `approved`.
- Si el usuario no es Curador, denegar la acción.

## Criterios de aceptación

- [x] Dado un convenio `approved` y una fecha de firma válida, cuando el curador formaliza, entonces el estado pasa a `formalized` y `signed_at` queda con la fecha ingresada.
- [x] Dado un convenio `requested`, `rejected`, `formalized` o `closed`, cuando se intenta formalizar, entonces se rechaza.
- [x] Dada una fecha de firma faltante o inválida, cuando se intenta formalizar, entonces el convenio permanece en `approved`.
- [x] Dado un convenio formalizado, cuando se consulta el detalle, entonces se muestra la fecha de formalización y se habilitan las acciones siguientes.
- [x] Dado un usuario sin rol Curador, cuando intenta formalizar, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El diagrama de actividad menciona «condiciones para formalizar» sin modelarlas en el esquema; se asume la fecha de firma como condición mínima. Si se requieren documentos o aprobaciones adicionales, habría que ampliar el modelo.
- Corresponde a UI-A13.
