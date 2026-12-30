---
tipo: historia-de-usuario
id: US-018
epica: "E05 — Taquilla y operación de visitas"
rol: Operador
casos_de_uso: [U06, U46, U47, U48, U49, U50, U51, U52]
prioridad: Must
justificacion_prioridad: "Permite atender reservas de visitas guiadas presencialmente con las mismas garantías de cupo, precio y boleto válido."
estimacion: 8
dependencias: [US-006, US-007, US-008, US-014]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-018 — Registrar reserva de visita guiada en taquilla

**Historia:** Como **Operador**, quiero **registrar reservas de visitas guiadas en taquilla seleccionando tour, tipo de entrada y datos del visitante** para **emitir boletos de visita guiada con serial y QR y notificar al guía**.

## Precondiciones

- US-006, US-007, US-008 y US-014 completadas.
- El operador tiene sesión activa con rol `operator`; existen tours disponibles.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `schedules`, `guides`, `languages`, `guides_languages`, `ticket_types`, `tickets`, `exhibitions`.
- **Estados o campos clave:** `tickets.tour_id`, `visit_date`, `names`, `surnames`, `unit_price`, `final_price`; cupo `tours.max_capacity`.
- **Reglas/invariantes:** tour existente y con cupo; fecha de visita coherente con el día semanal del horario; guía con el idioma elegido; precio con descuento válido; no sobreventa; un boleto por visitante; nombres y apellidos obligatorios.

## Flujo principal

1. El operador abre la pantalla de reserva de visita guiada en taquilla (UI-A19).
2. Elige exposición, fecha, idioma y tour disponible.
3. Selecciona tipo de entrada (U46) y cantidad.
4. Registra nombres y apellidos de cada visitante (U47).
5. El sistema verifica disponibilidad (U50): tour, idioma, día de horario y cupo.
6. El operador confirma y se procesa el pago simulado (U48).
7. Si se aprueba, se crean los boletos con `tour_id`, `visit_date` y precios (U49).
8. El sistema genera serial y QR, notifica al guía (U51) y muestra el comprobante.
9. El operador puede consultar la reserva creada (U52).

## Flujos alternos / errores

- Si no hay tours para el idioma/fecha, mostrar estado vacío y permitir cambiar filtros.
- Si el cupo se agota, rechazar la reserva e impedir sobreventa.
- Si el pago se rechaza, no crear boletos ni consumir cupo.
- Si falla la persistencia tras un cobro aprobado, solicitar reembolso simulado.
- Si el tour no existe o el día no coincide, no ofrecerlo como disponible.

## Criterios de aceptación

- [x] Dado un operador autenticado y un tour disponible, cuando completa la reserva con pago aprobado, entonces se crea el boleto con `tour_id` y precio correcto.
- [x] Dado un tour con cupo lleno, cuando el operador intenta reservar, entonces el sistema lo impide.
- [x] Dada una reserva exitosa, cuando se muestra el comprobante, entonces incluye serial y QR del boleto.
- [x] Dada una reserva exitosa, cuando el guía consulta sus visitas asignadas, entonces la visita está disponible.
- [x] Dado un pago rechazado, cuando finaliza el intento, entonces no se crea boleto ni se ocupa cupo.

## Notas / riesgos / decisiones pendientes

- El diseño de interfaces no tenía pantalla específica para U06; se propone añadir UI-A19 «Reserva de visita guiada en taquilla» (ver actualización del documento de interfaces).
- Mecanismo de notificación al guía pendiente de definición (aviso en aplicación visible en Mis visitas).
- Debe usarse transacción para reservar cupo sin sobreventa.
- Implementación: `/admin/taquilla?modo=visita-guiada` (UI-A19) con asistente de 6 pasos y acciones `consultarToursTaquillaAction`/`reservarVisitaTaquillaAction`; reutiliza `reservarVisitaGuiada`/`consultarToursVisitaGuiada` de `modules/ventas` (cupo atómico por `(tour_id, visit_date)`). Se implementó `/admin/mis-visitas` para el guía (listado de tours asignados como aviso U51) y el comprobante enlaza a `/admin/reservas`.
- Pendiente de verificación manual en navegador real y contra PostgreSQL real.
