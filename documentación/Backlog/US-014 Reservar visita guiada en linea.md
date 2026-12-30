---
tipo: historia-de-usuario
id: US-014
epica: "E04 — Compra y reserva en línea"
rol: Visitante
casos_de_uso: [U03, U46, U47, U48, U49, U50, U51]
prioridad: Must
justificacion_prioridad: "Es el segundo flujo de valor del portal: reservar visitas guiadas con guías, idiomas y horarios disponibles."
estimacion: 8
dependencias: [US-006, US-007, US-012, US-020, US-021, US-022, US-042]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-014 — Reservar visita guiada en línea

**Historia:** Como **Visitante**, quiero **reservar una visita guiada eligiendo idioma, horario disponible, tipo de entrada y datos del visitante** para **participar en una visita con un guía especializado y recibir un boleto con serial y QR**.

## Precondiciones

- US-006, US-007, US-012, US-020, US-021, US-022 y US-042 completadas.
- Existen `tours` programados con cupo disponible y guías con idiomas asignados.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `schedules`, `guides`, `languages`, `guides_languages`, `ticket_types`, `tickets`, `exhibitions`.
- **Estados o campos clave:** `tickets.tour_id`, `visit_date`, `names`, `surnames`, `unit_price`, `final_price`; `tours.max_capacity`, `schedules.day`, `start_time`, `end_time`; idioma del guía.
- **Reglas/invariantes:** el tour debe existir; el guía debe dominar el idioma elegido; la fecha de visita debe corresponder al día semanal del horario (`schedules.day` ISO 1–7); la disponibilidad se calcula como boletos reservados con ese `tour_id` menor que `max_capacity`; precio según exposición y descuento del tipo de entrada; nombres y apellidos obligatorios.

## Flujo principal

1. El visitante accede a `/visitas-guiadas/reservar` y elige exposición y fecha de visita.
2. Selecciona idioma y el sistema muestra los tours disponibles para esa fecha, ordenados por horario.
3. El visitante selecciona tour, tipo de entrada (U46) y cantidad.
4. Registra nombres y apellidos de cada visitante (U47).
5. El sistema verifica disponibilidad de la visita (U50): tour existente, idioma del guía y cupo disponible.
6. El visitante confirma y realiza el pago simulado (U48).
7. Si el pago se aprueba, el sistema crea los boletos con `tour_id`, `visit_date` y precios calculados.
8. El sistema genera serial y QR de cada boleto (U49) y notifica al guía (U51).
9. Se muestra la confirmación con comprobante QR/serial.

## Flujos alternos / errores

- Si no hay tours disponibles para el idioma/fecha, mostrar estado vacío con opciones alternativas.
- Si el cupo está lleno o se agota durante la confirmación, bloquear la reserva e impedir sobreventa.
- Si el número de boletos solicitado excede el cupo restante, rechazar con mensaje claro.
- Si el pago se rechaza, no crear boletos ni consumir cupo.
- Si el pago se aprueba y falla la persistencia, solicitar reembolso simulado y no emitir boletos.
- Si el idioma no lo domina ningún guía del tour, el tour no aparece como disponible.

## Criterios de aceptación

- [x] Dado un tour con cupo disponible y guía con el idioma elegido, cuando el visitante completa la reserva con pago aprobado, entonces se crea el boleto con `tour_id`, `visit_date` y precios correctos.
- [x] Dado un tour con cupo lleno, cuando el visitante intenta reservar, entonces el sistema impide la reserva y no lo muestra como disponible.
- [x] Dado un tour cuyo horario es de un día distinto a la fecha de visita, cuando se valida la disponibilidad, entonces no se ofrece.
- [x] Dado un pago rechazado, cuando finaliza el intento, entonces no se crea boleto ni se incrementa el cupo ocupado.
- [x] Dado un boleto de visita guiada emitido, cuando se muestra la confirmación, entonces incluye serial, QR y datos del tour (guía, día y horario).
- [x] Dada una reserva confirmada, cuando el guía consulta sus visitas asignadas, entonces la visita aparece notificada/visible.

## Notas / riesgos / decisiones pendientes

- El mecanismo concreto de notificación al guía (U51) no tiene tabla ni servicio de correo en el stack; se asume aviso en la aplicación visible en «Mis visitas». Definir si se requiere correo externo.
- No se almacena idioma en `tickets`; el idioma se deriva del guía del tour y sus `guides_languages`.
- La reserva concurrente debe ejecutarse en transacción para evitar sobreventa del cupo.
- Los horarios son bloques semanales recurrentes; la reserva debe validar el día de la semana de `visit_date`.
