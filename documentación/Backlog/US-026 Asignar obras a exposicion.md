---
tipo: historia-de-usuario
id: US-026
epica: "E06 — Catálogo del museo"
rol: Curador
casos_de_uso: [U33, U23, U35]
prioridad: Must
justificacion_prioridad: "Define qué obras componen y se exhiben en cada exposición, tanto propias como prestadas."
estimacion: 5
dependencias: [US-025, US-035]
estado: Completada
sprint: 5
creada: 2026-12-29
---

# US-026 — Asignar obras a exposición

**Historia:** Como **Curador**, quiero **asociar y desasociar obras del inventario a una exposición** para **definir su contenido artístico y publicarlo en el catálogo y detalle público**.

## Precondiciones

- US-025 y US-035 completadas.
- Existen exposiciones y obras registradas en `artworks`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions_artworks`, `exhibitions`, `artworks`.
- **Estados o campos clave:** `exhibition_id`, `artwork_id` (PK compuesta).
- **Reglas/invariantes:** una obra no puede estar duplicada en la misma exposición (PK compuesta); exposición y obra deben existir; la relación es N:M; al eliminar exposición u obra, las asociaciones se eliminan por `ON DELETE CASCADE`; no se restringe tipo de propiedad, por lo que pueden asignarse obras propias y prestadas.

## Flujo principal

1. El curador abre `/admin/exposiciones` y selecciona una exposición, consultándola (U23).
2. El sistema muestra las obras actualmente asignadas.
3. El curador busca y consulta obras disponibles (U35) con filtros por nombre, autor, tipo, corriente o ubicación.
4. Selecciona una o más obras y confirma la asignación (U33).
5. El sistema valida que no estén ya asignadas y guarda las filas en `exhibitions_artworks`.
6. El curador puede desasociar una obra previamente asignada tras confirmación.
7. El catálogo público de la exposición refleja las obras asignadas.

## Flujos alternos / errores

- Si la obra ya está asignada a la exposición, impedir duplicado con mensaje claro.
- Si la exposición o la obra no existen, rechazar la operación.
- Si no hay obras disponibles, mostrar estado vacío.
- Si se intenta quitar una obra y falla la operación, conservar la asignación existente.

## Criterios de aceptación

- [x] Dadas una exposición y una obra existentes, cuando el curador las asigna, entonces se crea la fila en `exhibitions_artworks`.
- [x] Dada una obra ya asignada a la misma exposición, cuando se intenta asignar de nuevo, entonces el sistema lo rechaza.
- [x] Dada una exposición con obras asignadas, cuando el curador consulta su detalle en backoffice, entonces ve las obras asociadas.
- [x] Dada una obra asignada, cuando el curador la desasocia, entonces deja de mostrarse en la exposición pública.
- [x] Dado un usuario sin rol Curador, cuando intenta asignar obras, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- No se valida en esquema que las obras asignadas estén en sala ni que la exposición sea temporal; las reglas de negocio adicionales pueden añadirse en aplicación si se requieren.
- Corresponde a UI-A11 y a los includes U23 y U35.
- Implementación: `/admin/exposiciones/[id]` con resumen de la exposición, obras asignadas, selector reutilizable de US-035 (con búsqueda/filtros y exclusión de obras ya asignadas), asignación múltiple transaccional y desasociación confirmada. Casos de uso y puerto `RepositorioObrasExposicion` en `modules/catalogo` sobre `exhibitions_artworks`; `catalogo` no depende de `inventario` (composición en la página). Las Server Actions revalidan `curator` y revalidan también la vista pública `/exposiciones/[id]`.
- El catálogo público ya reflejaba `exhibitions_artworks` vía `obtenerDetalleExposicion`, sin cambios. Pendiente verificación de integración contra PostgreSQL real y revisión visual en navegador.
