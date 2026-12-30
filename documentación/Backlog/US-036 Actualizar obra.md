---
tipo: historia-de-usuario
id: US-036
epica: "E08 — Inventario de obras"
rol: Encargado de inventario
casos_de_uso: [U36]
prioridad: Must
justificacion_prioridad: "Mantener los datos del inventario actualizados (ubicación, conservación, valor) es una función esencial del encargado."
estimacion: 3
dependencias: [US-035]
estado: Completada
sprint: 7
creada: 2026-12-29
---

# US-036 — Actualizar obra

**Historia:** Como **Encargado de inventario**, quiero **editar los datos de una obra registrada** para **corregir o actualizar su información artística, de conservación, valor o ubicación**.

## Precondiciones

- US-035 completada; el usuario tiene rol `inventory_manager`.
- Existe la obra a actualizar.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `artworks`, `locations`, `external_museums`.
- **Estados o campos clave:** todos los campos editables de `artworks`: nombre, tipo, autor, corriente artística, año, fecha de exhibición, estado de conservación, valor asegurado, ubicación, propiedad y museo propietario.
- **Reglas/invariantes:** se mantienen todas las validaciones de creación: tipo permitido, año 1–9999, valor asegurado ≥ 0, coherencia de propiedad con `owner_museum_id`, ubicación existente; no se puede dejar la obra sin ubicación.

## Flujo principal

1. El encargado localiza la obra desde el listado (US-035) y abre su detalle.
2. Selecciona «Editar».
3. El formulario se precarga con los datos actuales.
4. Modifica los campos deseados; si cambia la propiedad, el formulario condiciona la selección del museo externo.
5. El sistema valida todas las reglas.
6. Guarda los cambios y muestra confirmación y detalle actualizado.

## Flujos alternos / errores

- Si se viola la regla de propiedad (propia con museo o prestada sin museo), rechazar con validación.
- Si el tipo, año, valor o ubicación son inválidos, mostrar error por campo.
- Si la obra ya no existe, informar y volver al listado.
- Si el usuario no es Encargado de inventario, denegar la edición.

## Criterios de aceptación

- [x] Dada una obra existente, cuando el encargado modifica datos válidos y guarda, entonces los cambios persisten y se muestran actualizados.
- [x] Dado un cambio que viola la regla de propiedad, cuando se intenta guardar, entonces se rechaza.
- [x] Dado un valor asegurado negativo o año fuera de rango, cuando se intenta guardar, entonces se rechaza.
- [x] Dada una ubicación inexistente seleccionada, cuando se intenta guardar, entonces se rechaza.
- [x] Dado un usuario sin rol Encargado de inventario, cuando intenta actualizar una obra, entonces se rechaza.

## Notas / riesgos / decisiones pendientes

- Cambiar la ubicación desde esta pantalla y mediante US-038 (reubicación de obras en tránsito) debe ser coherente; US-038 se enfoca en obras prestadas en tránsito.
- No se guarda historial de cambios ni de ubicaciones anteriores.
