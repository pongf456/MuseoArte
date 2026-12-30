---
tipo: historia-de-usuario
id: US-034
epica: "E08 — Inventario de obras"
rol: Encargado de inventario
casos_de_uso: [U34, U19]
prioridad: Must
justificacion_prioridad: "El inventario de obras es la base del catálogo, de las exposiciones y de los convenios de préstamo."
estimacion: 5
dependencias: [US-002, US-008, US-023, US-024]
estado: Completada
sprint: 6
creada: 2026-12-29
---

# US-034 — Registrar obra en inventario y obras en tránsito

**Historia:** Como **Encargado de inventario**, quiero **registrar obras propias y prestadas indicando sus datos artísticos, valor, estado de conservación y ubicación, y registrar el tránsito de obras prestadas** para **mantener un inventario detallado y trazable de las obras del museo**.

## Precondiciones

- US-002, US-008, US-023 y US-024 completadas.
- Existen ubicaciones (`locations`) y museos externos (`external_museums`) cargados.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `external_museums`; `loan_items` para el tránsito de obras prestadas.
- **Estados o campos clave:** `artworks.location_id`, `owner_museum_id`, `name`, `type`, `author`, `conservation_status`, `creation_year`, `display_date`, `is_owned`, `insured_value`, `artistic_movement`; `loan_items.status` (`requested` → `in_transit`).
- **Reglas/invariantes:** `type` en `painting`, `sculpture`, `photography`; `creation_year` entre 1 y 9999; `insured_value >= 0`; regla de propiedad: obra propia (`is_owned = true`) tiene `owner_museum_id` nulo, obra prestada (`is_owned = false`) tiene museo propietario obligatorio; `location_id` obligatoria y existente; para marcar un ítem en tránsito, el convenio debe estar `formalized` y el ítem en `requested`.

## Flujo principal

1. El encargado accede a `/admin/obras` (UI-A14).
2. Consulta y selecciona una ubicación existente (U19), que puede ser sala o bóveda.
3. Indica si la obra es propia o prestada.
4. Si es prestada, selecciona el museo externo propietario.
5. Ingresa nombre, tipo, autor, corriente artística, año de creación, estado de conservación, valor asegurado y fecha de exhibición si aplica.
6. El sistema valida todas las reglas y guarda la obra en `artworks`.
7. Si la obra corresponde a un ítem de préstamo de un convenio formalizado, el encargado puede registrar su tránsito cambiando el ítem a `in_transit`.
8. La obra queda disponible para consulta, asignación a exposiciones y convenios.

## Flujos alternos / errores

- Si se marca obra propia con museo externo o prestada sin museo, rechazar con mensaje claro.
- Si el tipo no es válido, el año está fuera de rango o el valor asegurado es negativo, mostrar validación.
- Si la ubicación no existe, rechazar.
- Si no hay ubicaciones o museos externos, mostrar estado vacío con indicación de gestionarlos primero (para el museo externo, el Curador).
- Si el ítem de préstamo no está en `requested` o el convenio no está `formalized`, impedir el cambio a `in_transit`.
- Si el usuario no es Encargado de inventario, denegar la creación (el Curador solo consulta según su rol).

## Criterios de aceptación

- [x] Dado un encargado autenticado y una ubicación existente, cuando registra una obra propia con datos válidos, entonces se crea en `artworks` con `owner_museum_id` nulo.
- [x] Dado un encargado autenticado y un museo externo, cuando registra una obra prestada, entonces se crea con `is_owned = false` y el `owner_museum_id` seleccionado.
- [x] Dado un intento de guardar una obra propia con museo externo o prestada sin museo, entonces el sistema lo rechaza.
- [x] Dado un tipo, año o valor asegurado inválido, cuando se intenta guardar, entonces se rechaza con validación.
- [x] Dado un ítem `requested` de un convenio `formalized`, cuando el encargado registra el tránsito, entonces el ítem pasa a `in_transit`.
- [x] Dado un encargado autenticado, cuando consulta ubicaciones durante el registro, entonces puede seleccionar salas y bóvedas existentes.
- [x] Dado un usuario sin rol Encargado de inventario, cuando intenta registrar una obra, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- El nombre U34 «Registrar obras en tránsito» cubre el alta de obras del inventario y el paso a tránsito de obras prestadas; el diseño de interfaces lo refleja como «Gestión de obras».
- El paso a `in_transit` puede complementarse con US-038 para reubicar la obra; la asignación a exposición la realiza el Curador en US-026.
- No se guarda historial de ubicaciones de la obra; solo la ubicación actual.
