---
tipo: historia-de-usuario
id: US-016
epica: "E04 — Compra y reserva en línea"
rol: Visitante / Operador
casos_de_uso: [U04, U51, U52]
prioridad: Should
justificacion_prioridad: "Da soporte postventa a las reservas de visitas guiadas y libera cupo; no es imprescindible para el camino feliz de compra."
estimacion: 3
dependencias: [US-014, US-015]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-016 — Cancelar reserva de visita guiada

**Historia:** Como **Visitante u Operador**, quiero **cancelar una reserva de visita guiada existente** para **liberar el cupo y notificar al guía cuando ya no se realizará la visita**.

## Precondiciones

- US-014 y US-015 completadas.
- Existe una reserva de visita guiada (`tickets.tour_id` no nulo).

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`, `tours`, `schedules`, `guides`.
- **Estados o campos clave:** `tickets.tour_id`, `visit_date`, `names`, `surnames`; cupo del tour; notificación al guía.
- **Reglas/invariantes:** solo se cancelan boletos con visita guiada (`tour_id` no nulo); el visitante debe acreditar los datos del boleto o el operador debe tener sesión autorizada; al cancelar se libera el cupo del tour y se notifica al guía.

## Flujo principal

1. El visitante o el operador localiza la reserva (U52) mediante la consulta correspondiente.
2. El sistema verifica que el boleto corresponda a una visita guiada.
3. Se muestra la confirmación explicando la consecuencia de la cancelación.
4. Al confirmar, el sistema elimina la reserva del boleto (o la marca como cancelada según la decisión de esquema) y libera el cupo.
5. El sistema notifica al guía (U51) sobre la cancelación.
6. Se muestra confirmación al usuario y, si aplica, el reembolso simulado.

## Flujos alternos / errores

- Si el boleto no existe o los datos no coinciden, rechazar sin revelar información.
- Si el boleto no incluye visita guiada, indicar que no es cancelable mediante este caso de uso.
- Si la notificación al guía falla, la cancelación debe completarse igualmente y registrar el fallo.
- Si la reserva ya fue cancelada o la visita ya ocurrió, impedir una nueva cancelación.

## Criterios de aceptación

- [x] Dada una reserva de visita guiada existente, cuando el visitante acredita sus datos y confirma la cancelación, entonces la reserva se cancela y el cupo se libera.
- [x] Dado un operador autenticado, cuando cancela una reserva desde el backoffice, entonces el sistema actualiza la reserva y notifica al guía.
- [x] Dado un boleto sin `tour_id`, cuando se intenta cancelar con este flujo, entonces el sistema lo rechaza indicando que no es una reserva de visita guiada.
- [x] Dada una cancelación exitosa, cuando el guía consulta sus visitas, entonces la reserva aparece cancelada o ya no figura como activa.

## Notas / riesgos / decisiones pendientes

- Decisiones tomadas (al implementar): la cancelación elimina la fila de `tickets` (libera el cupo por `(tour_id, visit_date)`), solicita reembolso simulado por `PasarelaPago` antes de borrar y se bloquea si la visita ya ocurrió (`visit_date < hoy`, zona `America/Bogota`). No hay estado de cancelación ni historial del boleto.
- Política de reembolso y plazo límite de cancelación: reembolso simulado en toda cancelación válida; sin límite adicional salvo que la visita no haya ocurrido.
- Corresponde a U04 en los diagramas de cliente y operador; el diseño de interfaces no la asigna a una pantalla específica.
