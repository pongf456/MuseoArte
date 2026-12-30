---
tipo: historia-de-usuario
id: US-025
epica: "E06 — Catálogo del museo"
rol: Curador
casos_de_uso: [U12, U22, U23, U24, U25]
prioridad: Must
justificacion_prioridad: "Las exposiciones son el eje del catálogo, de la venta de entradas y de los convenios temporales."
estimacion: 5
dependencias: [US-008]
estado: Completada
sprint: 5
creada: 2026-12-29
---

# US-025 — Gestionar exposiciones

**Historia:** Como **Curador**, quiero **registrar, consultar, actualizar y cancelar exposiciones permanentes y temporales** para **mantener la oferta cultural del museo y habilitar la venta de entradas y los préstamos de obras**.

## Precondiciones

- US-008 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`; referenciada por `tickets`, `loan_agreements` y `exhibitions_artworks`.
- **Estados o campos clave:** `title`, `type` (`permanent`/`temporary`), `start_date`, `end_date`, `ticket_price`.
- **Reglas/invariantes:** permanente exige `start_date` y `end_date` nulos; temporal exige ambas fechas y `end_date > start_date`; `ticket_price >= 0`; título obligatorio (máx. 200 caracteres).

## Flujo principal

1. El curador accede a `/admin/exposiciones` (UI-A11).
2. Consulta el listado y busca exposiciones (U23).
3. Registra una exposición (U22): título, tipo, fechas según tipo y precio.
4. Actualiza los datos de una exposición existente (U24) respetando las reglas.
5. Cancela una exposición (U25) tras confirmación; el sistema solo permite la operación si no hay boletos ni convenios asociados.

## Flujos alternos / errores

- Si es permanente y se envían fechas, o es temporal y falta alguna fecha, rechazar con validación.
- Si `end_date <= start_date`, rechazar.
- Si el precio es negativo, rechazar.
- Si la exposición tiene boletos o convenios asociados, bloquear la cancelación/eliminación y explicar el motivo.
- Si no existe, informar que ya no está disponible.

## Criterios de aceptación

- [x] Dado un curador autenticado, cuando registra una exposición permanente sin fechas y precio no negativo, entonces se guarda correctamente.
- [x] Dado un curador autenticado, cuando registra una exposición temporal con fechas válidas, entonces se guarda correctamente.
- [x] Dada una exposición temporal con `end_date <= start_date`, cuando se intenta guardar, entonces el sistema lo rechaza.
- [x] Dada una exposición con boletos o convenios, cuando se intenta cancelar, entonces el sistema lo bloquea mostrando el motivo.
- [x] Dada una exposición sin boletos ni convenios, cuando el curador confirma la cancelación, entonces se elimina y muestra confirmación.
- [x] Dado el listado, cuando el curador consulta exposiciones, entonces ve tipo, fechas y precio.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campo de estado «cancelada»: la cancelación se modela como eliminación bloqueada por FK `RESTRICT` de `tickets` y `loan_agreements`. Si se requiere conservar historial, habría que añadir un estado.
- `exhibitions_artworks` tiene `ON DELETE CASCADE`; al eliminar una exposición sin boletos ni convenios se eliminan sus asociaciones de obras.
- Corresponde a UI-A11.
- Implementación: `/admin/exposiciones` en `modules/catalogo` reutilizando `Exposicion` y el repositorio Drizzle (con puerto de gestión separado para no alterar el catálogo público). Listado con búsqueda, alta, edición y cancelación bloqueada por referencias (`23503`); validación zod compartida (título 1–200, tipo, fechas condicionadas, `end_date > start_date`, precio ≥ 0); Server Actions revalidan `curator`. Se añadió la ruta placeholder de detalle `/admin/exposiciones/[id]` para US-026.
- Pendiente verificación de la integración con PostgreSQL real y del reflejo en el catálogo público tras cancelar.
