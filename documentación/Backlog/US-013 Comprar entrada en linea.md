---
tipo: historia-de-usuario
id: US-013
epica: "E04 — Compra y reserva en línea"
rol: Visitante
casos_de_uso: [U02, U45, U46, U47, U48, U49]
prioridad: Must
justificacion_prioridad: "Es el flujo de valor principal del portal público: vender entradas en línea y emitir boletos válidos."
estimacion: 8
dependencias: [US-006, US-007, US-011, US-012]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-013 — Comprar entrada en línea

**Historia:** Como **Visitante**, quiero **comprar una entrada en línea seleccionando exposición, fecha y tipo de entrada** para **asegurar mi acceso al museo y recibir un boleto con serial y código QR**.

## Precondiciones

- US-006, US-007, US-011 y US-012 completadas.
- Existe al menos una exposición vendible y tipos de entrada configurados en `ticket_types`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `ticket_types`, `tickets`.
- **Estados o campos clave:** `tickets.exhibition_id`, `ticket_type_id`, `tour_id` (nulo en esta compra), `names`, `surnames`, `unit_price`, `final_price`, `purchased_at`, `visit_date`; serial/QR del boleto.
- **Reglas/invariantes:** la exposición debe existir y ser vendible para la fecha de visita (temporal: dentro de `start_date`–`end_date`; permanente: siempre vigente); no existe cupo para exposiciones; `discount_percentage` entre 0 y 100; `unit_price` = `exhibitions.ticket_price`; `final_price` = precio con descuento, redondeado a 2 decimales, con `0 <= final_price <= unit_price`; nombres y apellidos obligatorios; cada boleto pertenece a un visitante.

## Flujo principal

1. El visitante entra a `/entradas/comprar` y elige una exposición disponible para la fecha de visita (U45).
2. Selecciona fecha de visita, tipo de entrada (U46) y cantidad.
3. Registra nombres y apellidos de cada visitante (U47).
4. El sistema muestra el resumen con precio unitario, descuento y precio final por boleto.
5. El visitante confirma y realiza el pago simulado (U48).
6. Si el pago se aprueba, el sistema persiste un boleto en `tickets` por visitante, con `tour_id` nulo y `visit_date`.
7. El sistema genera el serial firmado y el código QR de cada boleto y muestra la confirmación con comprobante (U49).
8. El visitante puede descargar o imprimir el comprobante con QR y serial.

## Flujos alternos / errores

- Si la exposición no existe o no está vigente para la fecha de visita, bloquear el avance con mensaje claro.
- Si falta nombre/apellido de un visitante o el tipo de entrada no existe, mostrar validación junto al campo.
- Si el pago se rechaza, no se guarda ningún boleto y se permite corregir/reintentar en el mismo paso.
- Si el pago fue aprobado pero falla la persistencia, solicitar el reembolso simulado por `PasarelaPago` y devolver error de compensación sin boleto emitido.
- Si el visitante vuelve a un paso anterior, conservar los datos ya ingresados.

## Criterios de aceptación

- [x] Dada una exposición vendible y una fecha válida, cuando el visitante completa el asistente con pago aprobado, entonces se crean los boletos con `unit_price`, `final_price`, `tour_id` nulo y `visit_date` correctos.
- [x] Dado un tipo de entrada con descuento, cuando se calcula el precio final, entonces se aplica el porcentaje y se cumple `0 <= final_price <= unit_price`.
- [x] Dado un pago rechazado, cuando finaliza el intento, entonces no existe registro en `tickets` y se informa el rechazo.
- [x] Dado un cobro aprobado con fallo posterior de persistencia, cuando ocurre el error, entonces se solicita reembolso simulado y no se emite boleto.
- [x] Dada una exposición temporal fuera de su rango de fechas, cuando se intenta comprar para esa fecha, entonces la operación se rechaza.
- [x] Dado un boleto emitido, cuando se muestra la confirmación, entonces aparecen su serial y su código QR descargable/imprimible.
- [x] Dada una compra de N entradas, cuando se completa, entonces se emite un boleto con QR y serial por cada visitante.

## Notas / riesgos / decisiones pendientes

- El pago es simulado; no se procesan cobros reales ni se solicitan datos bancarios.
- La cantidad mayor a 1 implica un boleto por visitante con datos individuales; el asistente debe recolectar nombres y apellidos de cada uno.
- No se modelan reintentos, timeouts ni idempotencia de la pasarela, conforme al alcance del diagrama de secuencia.
- La validación de boletos se implementa en US-019 y la consulta posterior en US-015.
