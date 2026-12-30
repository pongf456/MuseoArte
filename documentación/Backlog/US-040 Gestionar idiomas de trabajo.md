---
tipo: historia-de-usuario
id: US-040
epica: "E09 — Portal del guía"
rol: Guía
casos_de_uso: [U40, U41, U42]
prioridad: Should
justificacion_prioridad: "Los idiomas del guía determinan las visitas que puede atender; es importante para la asignación, aunque puede completarse tras el flujo principal de guía."
estimacion: 3
dependencias: [US-002, US-008]
estado: Completada
sprint: 7
creada: 2026-12-29
---

# US-040 — Gestionar idiomas de trabajo

**Historia:** Como **Guía**, quiero **consultar, añadir y eliminar los idiomas que domino** para **que las visitas guiadas solo se ofrezcan en idiomas que puedo atender**.

## Precondiciones

- US-002 y US-008 completadas.
- El usuario tiene rol `guide` y registro vinculado en `guides`; existe el catálogo de idiomas en `languages`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `guides`, `languages`, `guides_languages`.
- **Estados o campos clave:** `guides_languages.guide_id`, `language_id` (PK compuesta); idiomas disponibles en `languages`.
- **Reglas/invariantes:** el guía solo gestiona sus propios idiomas; una pareja guía-idioma no se repite (PK compuesta); el idioma debe existir en `languages`; no se crean idiomas nuevos desde esta pantalla.

## Flujo principal

1. El guía accede a `/admin/mis-idiomas` (UI-A17).
2. El sistema lista los idiomas que domina el guía (U40).
3. El guía selecciona «Añadir idioma» y elige uno del catálogo no asignado (U41).
4. El sistema valida y crea la fila en `guides_languages`.
5. El guía puede eliminar un idioma asignado (U42), confirmando la acción.
6. El sistema elimina la fila y actualiza el listado.

## Flujos alternos / errores

- Si el idioma ya está asignado, impedir duplicado con mensaje claro.
- Si el idioma no existe, rechazar.
- Si se intenta eliminar un idioma no asignado, informar que no está en la lista.
- Si el guía no tiene registro vinculado, mostrar aviso y no permitir modificaciones.
- Si el usuario no es Guía, denegar la gestión.

## Criterios de aceptación

- [x] Dado un guía autenticado, cuando consulta `/admin/mis-idiomas`, entonces ve solo sus idiomas de trabajo.
- [x] Dado un idioma del catálogo no asignado, cuando el guía lo añade, entonces se crea la fila en `guides_languages`.
- [x] Dado un idioma ya asignado al guía, cuando intenta añadirlo de nuevo, entonces se rechaza sin duplicar.
- [x] Dado un idioma asignado, cuando el guía confirma su eliminación, entonces la fila se elimina y deja de mostrarse.
- [x] Dado un usuario sin rol Guía, cuando intenta acceder a Mis idiomas, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Eliminar un idioma no modifica tours ni reservas ya existentes; define si debe impedirse cuando existan reservas futuras asociadas a ese idioma (no hay relación directa en el esquema).
- El catálogo `languages` se carga por seed (US-002); no existe caso de uso para gestionarlo.
- Implementada en `/admin/mis-idiomas` (solo `guide`): lista los idiomas propios y el catálogo no asignado, añade y elimina con confirmación mediante server actions que derivan la identidad del guía desde la sesión; aviso si el usuario no tiene registro en `guides`.
- Corresponde a UI-A17 y a los casos U40, U41 y U42.
