---
tipo: historia-de-usuario
id: US-030
epica: "E07 — Convenios temporales"
rol: Curador
casos_de_uso: [U13, U29]
prioridad: Must
justificacion_prioridad: "Las obras prestadas deben registrarse como recibidas y verificadas antes de exhibirse o devolverse."
estimacion: 5
dependencias: [US-029, US-034, US-035]
estado: Completada
sprint: 6
creada: 2026-12-29
---

# US-030 — Registrar recepción de obras prestadas

**Historia:** Como **Curador**, quiero **registrar la recepción y verificación de las obras de un convenio formalizado** para **confirmar que las obras llegaron y están listas para asignarse a la exposición**.

## Precondiciones

- US-029, US-034 y US-035 completadas.
- Existe un convenio en estado `formalized` con ítems en `requested` o `in_transit`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `loan_items`, `loan_agreements`, `artworks`.
- **Estados o campos clave:** `loan_items.status`: `requested`/`in_transit` → `received` → `verified`; `received_at` (timestamp con zona horaria); `returned_at` nulo.
- **Reglas/invariantes:** solo se recepcionan ítems de convenios `formalized`; `received_at` se registra al pasar a `received`; el estado `verified` se alcanza tras la verificación de la obra; `returned_at` debe ser nulo mientras no se devuelva; la regla `returned_at >= received_at` se valida en base de datos; un ítem `rejected` no puede recibirse.

## Flujo principal

1. El curador abre el detalle de un convenio `formalized` (UI-A13).
2. El sistema lista los ítems con su estado y datos de la obra.
3. El curador selecciona un ítem y registra su recepción; el sistema guarda `received_at` y estado `received`.
4. El curador registra la verificación de la obra; el sistema cambia el estado a `verified`.
5. Repite para cada ítem recibido.
6. El detalle del convenio refleja los estados y fechas actualizados.

## Flujos alternos / errores

- Si el convenio no está `formalized`, impedir la recepción.
- Si el ítem está `rejected`, `returned` o ya `verified`, rechazar la operación correspondiente.
- Si la obra no existe o el ítem no pertenece al convenio, rechazar.
- Si falla la actualización, no dejar estados parciales.

## Criterios de aceptación

- [x] Dado un convenio `formalized` y un ítem `requested` o `in_transit`, cuando el curador registra recepción, entonces el ítem pasa a `received` con `received_at` registrado.
- [x] Dado un ítem `received`, cuando el curador registra la verificación, entonces el ítem pasa a `verified`.
- [x] Dado un convenio no formalizado, cuando se intenta registrar recepción, entonces el sistema lo rechaza.
- [x] Dado un ítem `rejected`, cuando se intenta recibir, entonces el sistema lo rechaza.
- [x] Dado un ítem recibido, cuando se consulta el detalle del convenio, entonces se muestra su estado y fecha de recepción.
- [x] Dado un usuario sin rol Curador, cuando intenta registrar recepción, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- No existe caso de uso separado para la verificación (`verified`); se incluye como paso dentro de U29 según el diagrama de actividad y los estados de `loan_items`.
- El estado `in_transit` puede ser registrado por el Encargado de inventario en el tránsito de las obras (US-034/US-038); esta historia acepta recibir ítems desde `requested` o `in_transit`.
- Corresponde a UI-A13.
