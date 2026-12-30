---
tipo: historia-de-usuario
id: US-023
epica: "E06 — Catálogo del museo"
rol: Curador
casos_de_uso: [U10, U14, U15, U16, U17]
prioridad: Must
justificacion_prioridad: "Los museos externos son necesarios para registrar obras prestadas y formalizar convenios temporales."
estimacion: 3
dependencias: [US-008]
estado: Completada
sprint: 5
creada: 2026-12-29
---

# US-023 — Gestionar museos externos

**Historia:** Como **Curador**, quiero **registrar, consultar, actualizar y eliminar museos externos** para **mantener actualizado el catálogo de instituciones que pueden prestar obras al museo**.

## Precondiciones

- US-008 completada; el usuario tiene rol `curator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `external_museums`; referenciada por `artworks.owner_museum_id` y `loan_agreements.external_museum_id`.
- **Estados o campos clave:** `external_museums.id`, `name` (único, obligatorio).
- **Reglas/invariantes:** no puede existir dos museos con el mismo nombre (`uq_external_museums_name`); no se puede eliminar un museo referenciado por obras o convenios (`ON DELETE RESTRICT`).

## Flujo principal

1. El curador accede a `/admin/museos-externos` (UI-A09).
2. El sistema lista los museos externos y permite buscarlos (U15).
3. Para registrar (U14), ingresa el nombre; el sistema valida unicidad y guarda.
4. Para actualizar (U16), edita el nombre y guarda con las mismas validaciones.
5. Para eliminar (U17), confirma la acción; el sistema elimina si no tiene referencias.

## Flujos alternos / errores

- Si el nombre está vacío o supera 150 caracteres, mostrar validación.
- Si el nombre ya existe, rechazar con mensaje claro.
- Si el museo está referenciado por obras o convenios, bloquear la eliminación y explicar el motivo.
- Si el registro a editar/eliminar no existe, informar que ya no está disponible.

## Criterios de aceptación

- [x] Dado un nombre válido no existente, cuando el curador lo registra, entonces se crea el museo externo.
- [x] Dado un nombre ya registrado, cuando se intenta registrar o actualizar, entonces el sistema lo rechaza.
- [x] Dado un museo referenciado por una obra o convenio, cuando se intenta eliminar, entonces el sistema lo bloquea mostrando el motivo.
- [x] Dado un museo sin referencias, cuando el curador confirma su eliminación, entonces se elimina.
- [x] Dado un usuario sin rol Curador, cuando intenta gestionar museos externos, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- La entidad solo tiene `name`; no se modelan contacto, país ni otros datos.
- Corresponde a UI-A09 y a los casos U10 (paraguas) y U14–U17.
- Implementación: `/admin/museos-externos` con listado/búsqueda, alta, edición y eliminación confirmada; módulo hexagonal `modules/convenios` (puertos/servicios/adaptador Drizzle). Validación compartida con zod; duplicado detectado por comprobación previa y por `23505`; eliminación referenciada bloqueada por comprobación y `23503`. Server Actions revalidan `curator`. Se añadieron componentes shadcn `dialog`, `alert-dialog`, `empty`, `spinner`, `table`.
- Pendiente verificación de códigos de error reales de PostgreSQL y de los diálogos en navegador real.
