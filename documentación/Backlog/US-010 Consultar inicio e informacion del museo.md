---
tipo: historia-de-usuario
id: US-010
epica: "E03 — Portal público"
rol: Visitante
casos_de_uso: []
prioridad: Should
justificacion_prioridad: "Aporta contexto y descubrimiento al visitante, aunque los flujos de compra y reserva pueden iniciarse desde el catálogo."
estimacion: 2
dependencias: [US-002, US-004]
estado: Completada
sprint: 2
creada: 2026-12-29
---

# US-010 — Consultar inicio e información del museo

**Historia:** Como **Visitante**, quiero **ver la página de inicio con información del museo y exposiciones destacadas** para **conocer la oferta y acceder fácilmente al catálogo, compra de entradas y reserva de visitas**.

## Precondiciones

- US-002 y US-004 completadas.
- Existe información básica del museo configurable en la aplicación y exposiciones cargadas en `exhibitions`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`.
- **Estados o campos clave:** `title`, `type` (`permanent`/`temporary`), `start_date`, `end_date`, `ticket_price`.
- **Reglas/invariantes:** acceso público sin sesión (`/`); exposición temporal muestra fechas coherentes; precio de entrada mayor o igual a cero.

## Flujo principal

1. El visitante accede a `/`.
2. El sistema muestra la información institucional del museo.
3. El sistema consulta las exposiciones destacadas (por ejemplo, temporales vigentes o próximas) y las presenta en tarjetas.
4. Cada tarjeta enlaza al detalle de la exposición.
5. La página ofrece accesos a `/exposiciones`, `/entradas/comprar` y `/visitas-guiadas/reservar`.

## Flujos alternos / errores

- Si no hay exposiciones para destacar, mostrar un estado vacío con enlace al catálogo.
- Si falla la consulta de datos, mostrar un mensaje comprensible sin exponer detalles técnicos.

## Criterios de aceptación

- [ ] Dado un visitante sin sesión, cuando abre `/`, entonces ve la información del museo y las exposiciones destacadas sin necesidad de autenticarse.
- [ ] Dada una exposición destacada, cuando se selecciona su tarjeta, entonces navega a su detalle.
- [ ] Dado que no existen exposiciones cargadas, cuando se abre `/`, entonces se muestra un estado vacío claro.
- [ ] Dado el portal en móvil, cuando se visualiza la página, entonces el contenido es legible y navegable.

## Notas / riesgos / decisiones pendientes

- El esquema no tiene campo de «destacada» ni de publicación: el criterio de selección de destacadas debe definirse al implementar (por ejemplo, temporales vigentes/próximas).
- Corresponde a la pantalla UI-P01 del diseño de interfaces; no tiene caso de uso numerado en el diagrama.
