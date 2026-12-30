---
tipo: historia-de-usuario
id: US-012
epica: "E03 — Portal público"
rol: Visitante
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "El visitante necesita ver obras, fechas y precio antes de comprar una entrada o reservar una visita guiada."
estimacion: 3
dependencias: [US-011]
estado: Completada
sprint: 2
creada: 2026-12-29
---

# US-012 — Consultar detalle de exposición

**Historia:** Como **Visitante**, quiero **ver el detalle de una exposición con sus obras, fechas y precio** para **decidir si compro una entrada o reservo una visita guiada**.

## Precondiciones

- US-011 completada.
- La exposición solicitada existe y tiene obras opcionalmente asociadas en `exhibitions_artworks`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `exhibitions_artworks`, `artworks`, `locations`.
- **Estados o campos clave:** `title`, `type`, `start_date`, `end_date`, `ticket_price`; de cada obra: `name`, `author`, `type`, `creation_year`, `artistic_movement`.
- **Reglas/invariantes:** si el `id` no existe, responder 404; una exposición permanente no muestra fechas; las obras mostradas son las asociadas en `exhibitions_artworks`; acceso público sin sesión.

## Flujo principal

1. El visitante selecciona una exposición desde el catálogo o escribe `/exposiciones/[id]`.
2. El sistema carga la exposición por `id`.
3. Si es temporal, muestra fecha de inicio y fin; si es permanente, indica su condición.
4. Muestra el precio base de la entrada y el listado de obras asociadas con sus datos artísticos.
5. Presenta acciones para comprar entrada o reservar visita guiada.

## Flujos alternos / errores

- Si la exposición no existe, mostrar página 404 con enlace al catálogo.
- Si no tiene obras asociadas, mostrar estado vacío en la sección de obras.
- Si falla la carga, mostrar mensaje de error comprensible.

## Criterios de aceptación

- [ ] Dada una exposición existente, cuando el visitante abre su detalle, entonces ve título, tipo, fechas (si es temporal), precio y obras asociadas.
- [ ] Dado un identificador inexistente, cuando se accede a `/exposiciones/[id]`, entonces se muestra una respuesta 404.
- [ ] Dada una exposición sin obras asociadas, cuando se abre su detalle, entonces se muestra un estado vacío en la sección de obras.
- [ ] Dado el detalle de una exposición, cuando el visitante elige comprar o reservar, entonces es dirigido al flujo correspondiente.

## Notas / riesgos / decisiones pendientes

- Corresponde a la pantalla UI-P03.
- Debe decidirse si la ubicación exacta (sala o bóveda) de cada obra se muestra al público; por defecto se propone mostrar solo datos artísticos y no la bóveda.
