---
tipo: historia-de-usuario
id: US-020
epica: "E05 — Taquilla y operación de visitas"
rol: Operador
casos_de_uso: [U08, U53, U55]
prioridad: Must
justificacion_prioridad: "Sin guías registrados y con idiomas asignados no se pueden programar ni reservar visitas guiadas."
estimacion: 5
dependencias: [US-002, US-008]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-020 — Gestionar guías

**Historia:** Como **Operador**, quiero **registrar guías vinculados a un usuario del sistema, consultarlos y asignarles idiomas** para **contar con guías especializados disponibles para las visitas guiadas**.

## Precondiciones

- US-002 y US-008 completadas.
- Existen usuarios activos en `users` sin registro de guía y el catálogo de idiomas en `languages`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `guides`, `users`, `languages`, `guides_languages`.
- **Estados o campos clave:** `guides.user_id` único, `names`, `surnames`; `guides_languages.guide_id`, `language_id`; `users.is_active`.
- **Reglas/invariantes:** relación 1:1 entre usuario y guía (`uq_guides_user_id`); solo se asocia un usuario activo que no tenga guía; nombres y apellidos obligatorios; un guía puede tener varios idiomas (N:M, PK compuesta); no se repite el mismo idioma para el mismo guía.

## Flujo principal

1. El operador accede a `/admin/guias` (UI-A05).
2. El sistema lista los guías registrados y permite buscar/consultar (U53).
3. El operador elige «Registrar guía» (U08).
4. Selecciona un usuario activo sin guía asociado e ingresa nombres y apellidos.
5. El sistema valida unicidad y guarda el guía.
6. El operador consulta los idiomas del guía y asigna uno o más idiomas del catálogo (U55).
7. El sistema guarda las asociaciones y muestra la ficha actualizada.

## Flujos alternos / errores

- Si el usuario seleccionado ya tiene guía, impedir el registro con mensaje claro.
- Si el usuario está inactivo, no ofrecerlo o rechazarlo.
- Si faltan nombres o apellidos, mostrar validación por campo.
- Si se intenta asignar un idioma ya asignado, evitar duplicado.
- Si no hay usuarios disponibles, mostrar estado vacío con explicación.

## Criterios de aceptación

- [x] Dado un usuario activo sin guía, cuando el operador registra el guía con nombres y apellidos, entonces se crea el registro en `guides` con `user_id` único.
- [x] Dado un usuario que ya es guía, cuando se intenta registrar otro guía con ese usuario, entonces el sistema lo rechaza.
- [x] Dado un guía registrado, cuando el operador le asigna uno o varios idiomas, entonces se crean las filas en `guides_languages` sin duplicados.
- [x] Dado un operador autenticado, cuando consulta guías, entonces ve el listado con sus datos e idiomas asignados.
- [x] Dado un usuario sin rol Operador, cuando intenta gestionar guías, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- No existe caso de uso de gestión de usuarios; los usuarios guía deben existir previamente (seed/administración de BD).
- No hay casos de uso de edición o eliminación de guía; la historia cubre registro, consulta y asignación de idiomas.
- Corresponde a UI-A05 y cubre los includes U53 y U55.
