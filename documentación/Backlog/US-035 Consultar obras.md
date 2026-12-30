---
tipo: historia-de-usuario
id: US-035
epica: "E08 — Inventario de obras"
rol: Curador / Encargado de inventario
casos_de_uso: [U35]
prioridad: Must
justificacion_prioridad: "Curador y Encargado de inventario necesitan localizar obras para asignarlas a exposiciones, convenios o gestionarlas."
estimacion: 3
dependencias: [US-008, US-034]
estado: Completada
sprint: 5
creada: 2026-12-29
---

# US-035 — Consultar obras

**Historia:** Como **Curador o Encargado de inventario**, quiero **buscar y consultar las obras del inventario con filtros y ver su detalle** para **encontrar obras para exposiciones, convenios o tareas de inventario**.

## Precondiciones

- US-008 y US-034 completadas.
- Existen obras registradas en `artworks`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `external_museums`, `exhibitions_artworks`, `loan_items`.
- **Estados o campos clave:** todos los campos de `artworks`; ubicación actual; museo propietario; exposiciones asociadas; estado en préstamo si aplica.
- **Reglas/invariantes:** consulta de solo lectura; ambos roles autorizados pueden ver todas las obras; las búsquedas y filtros no modifican datos.

## Flujo principal

1. El usuario accede a `/admin/obras` (UI-A14) o al selector de obras desde exposiciones/convenios (UI-A11/UI-A12).
2. El sistema lista las obras con nombre, autor, tipo, ubicación y condición de propia/prestada.
3. El usuario busca por nombre o autor y filtra por tipo, corriente artística, ubicación y propiedad.
4. Selecciona una obra para ver su detalle: datos artísticos, año, valor asegurado, estado de conservación, ubicación y museo propietario si aplica.
5. El detalle muestra exposiciones asociadas y, si está en préstamo, el convenio y estado del ítem.

## Flujos alternos / errores

- Si no hay resultados, mostrar estado vacío con opción de limpiar filtros.
- Si no existen obras, mostrar estado vacío y, para el encargado, acceso a registrar la primera obra.
- Si la obra solicitada no existe, informar que no está disponible.

## Criterios de aceptación

- [x] Dado un encargado o curador autenticado, cuando abre el listado de obras, entonces ve las obras con su información principal.
- [x] Dado el listado, cuando busca por nombre/autor o filtra por tipo, ubicación o propiedad, entonces solo ve las obras que coinciden.
- [x] Dada una obra existente, cuando se abre su detalle, entonces se muestran todos sus datos artísticos, ubicación y propiedad.
- [x] Dado un usuario con rol no autorizado (Operador o Guía), cuando intenta consultar obras, entonces se rechaza.
- [x] Dada una obra asociada a una exposición, cuando se consulta su detalle, entonces se muestran las exposiciones asociadas.

## Notas / riesgos / decisiones pendientes

- U35 es un caso incluido en varias historias (U26, U33, U42/U34); esta historia lo define como funcionalidad consultable autónoma.
- El detalle de préstamo se apoya en `loan_items` sin exponer información de otros módulos no autorizada.
- Implementación: `/admin/obras` (listado con búsqueda normalizada y filtros por tipo, corriente, ubicación y propiedad) y `/admin/obras/[id]` (detalle con datos artísticos, ubicación, propiedad, exposiciones asociadas y préstamo/convenio si aplica), en `modules/inventario`. `/admin/obras` permitido a `curator` e `inventory_manager` y añadido «Obras» al menú del curador. La consulta y `SelectorObras` quedan reutilizables para US-026.
- Decisiones/pendientes: US-034 (registro de obras) sigue pendiente; el acceso para registrar la primera obra está deshabilitado/informativo. El listado filtra en memoria sin paginación (adecuado para el volumen actual). Sin prueba de integración contra PostgreSQL real.
