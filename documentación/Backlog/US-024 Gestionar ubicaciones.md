---
tipo: historia-de-usuario
id: US-024
epica: "E06 — Catálogo del museo"
rol: Curador
casos_de_uso: [U11, U18, U19, U20, U21]
prioridad: Must
justificacion_prioridad: "Las ubicaciones (salas y bóvedas) son obligatorias para registrar obras y para reubicar obras en tránsito."
estimacion: 3
dependencias: [US-008]
estado: Completada
sprint: 5
creada: 2026-12-29
---

# US-024 — Gestionar ubicaciones

**Historia:** Como **Curador**, quiero **registrar, consultar, actualizar y eliminar salas de exhibición y bóvedas** para **disponer de las ubicaciones donde se almacenan y exhiben las obras**.

## Precondiciones

- US-008 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `locations`; referenciada por `artworks.location_id`.
- **Estados o campos clave:** `locations.id`, `name` (único, requerido), `type` (`room` o `vault`).
- **Reglas/invariantes:** `type IN ('room','vault')`; nombre único (`uq_locations_name`); no se elimina una ubicación con obras asignadas (`ON DELETE RESTRICT`); el Encargado de inventario tiene acceso de solo consulta (U19).

## Flujo principal

1. El curador accede a `/admin/ubicaciones` (UI-A10).
2. El sistema lista y permite consultar ubicaciones (U19).
3. Registra una ubicación indicando nombre y tipo (U18).
4. Actualiza nombre o tipo (U20) con las mismas validaciones.
5. Elimina una ubicación no referenciada tras confirmar (U21).

## Flujos alternos / errores

- Si el nombre está vacío o duplicado, rechazar con validación.
- Si el tipo no es `room` ni `vault`, rechazar.
- Si la ubicación tiene obras asignadas, bloquear la eliminación y explicar el motivo.
- Si el Encargado de inventario intenta crear, editar o eliminar, denegar la acción.

## Criterios de aceptación

- [x] Dado un nombre válido y un tipo `room` o `vault`, cuando el curador registra la ubicación, entonces se guarda correctamente.
- [x] Dado un nombre de ubicación duplicado, cuando se intenta registrar o actualizar, entonces se rechaza.
- [x] Dada una ubicación con obras asignadas, cuando se intenta eliminar, entonces se bloquea mostrando el motivo.
- [x] Dado un encargado de inventario autenticado, cuando consulta ubicaciones, entonces puede verlas pero no modificarlas.
- [x] Dado un usuario sin rol Curador, cuando intenta crear o modificar ubicaciones, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Corresponde a UI-A10; el caso U19 también se utiliza en US-034 y US-038.
- No se modela capacidad ni descripción de la ubicación.
- Implementación: `/admin/ubicaciones` en `modules/inventario` (dominio de `Ubicacion`, casos de uso, puertos, adaptador Drizzle y composición). Listado/búsqueda/filtro por tipo, alta/edición con zod compartido (nombre ≤100, tipo `room`|`vault`) y eliminación confirmada bloqueada si hay obras (`23503`). El encargado de inventario accede en modo solo lectura; las Server Actions revalidan `curator`. Se conservó el permiso centralizado existente para `curator` e `inventory_manager`.
- Pendiente verificación de códigos de error reales de PostgreSQL contra la base real.
