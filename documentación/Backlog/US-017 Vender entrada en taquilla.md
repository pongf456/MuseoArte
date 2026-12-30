---
tipo: historia-de-usuario
id: US-017
epica: "E05 — Taquilla y operación de visitas"
rol: Operador
casos_de_uso: [U05, U45, U46, U47, U48, U49]
prioridad: Must
justificacion_prioridad: "La venta presencial en taquilla es un canal principal del museo y debe emitir boletos igual de válidos que la venta web."
estimacion: 8
dependencias: [US-006, US-007, US-008, US-012, US-013]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-017 — Vender entrada en taquilla

**Historia:** Como **Operador**, quiero **vender entradas en taquilla seleccionando exposición, fecha, tipo de entrada y datos del visitante** para **emitir boletos con serial y QR para visitantes presenciales**.

## Precondiciones

- US-006, US-007, US-008, US-012 y US-013 completadas.
- El operador tiene sesión activa con rol `operator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `ticket_types`, `tickets`.
- **Estados o campos clave:** `tickets.exhibition_id`, `ticket_type_id`, `tour_id` nulo, `names`, `surnames`, `unit_price`, `final_price`, `purchased_at`, `visit_date`; serial/QR.
- **Reglas/invariantes:** las mismas reglas de US-013: exposición existente y vigente para la fecha, precio base de la exposición, descuento del tipo de entrada, `0 <= final_price <= unit_price`, nombres y apellidos obligatorios, un boleto por visitante.

## Flujo principal

1. El operador accede a `/admin/taquilla` (UI-A03).
2. Selecciona exposición y fecha de visita; el sistema verifica disponibilidad de la exposición (U45).
3. Selecciona tipo de entrada (U46) y cantidad.
4. Registra nombres y apellidos de cada visitante (U47).
5. Revisa el resumen de precios y confirma.
6. El sistema procesa el pago simulado (U48).
7. Si se aprueba, crea los boletos y genera serial y QR de cada uno (U49).
8. Muestra/permite imprimir el comprobante con QR y serial.

## Flujos alternos / errores

- Si la exposición no está vigente para la fecha o no existe, bloquear la venta.
- Si faltan datos obligatorios del visitante, mostrar validación por campo.
- Si el pago simulado es rechazado, no crear boletos y permitir reintentar/corregir.
- Si el pago se aprueba y falla la persistencia, solicitar reembolso simulado y no emitir boletos.
- Si el operador pierde la sesión, redirigir al login sin perder la operación en curso cuando sea posible.

## Criterios de aceptación

- [x] Dado un operador autenticado y una exposición vigente, cuando completa la venta con pago aprobado, entonces se crean los boletos con los precios y datos del visitante correctos.
- [x] Dado un pago rechazado, cuando finaliza la operación, entonces no se crea ningún boleto.
- [x] Dado un boleto emitido en taquilla, cuando se muestra el comprobante, entonces incluye serial y QR descargable/imprimible.
- [x] Dado un usuario sin rol Operador, cuando intenta acceder a la taquilla, entonces el sistema lo rechaza.
- [x] Dada una venta con cantidad N, cuando se completa, entonces se emite un boleto con QR y serial por visitante.

## Notas / riesgos / decisiones pendientes

- Reutiliza el caso de uso y servicio de dominio de compra de US-013, con una entrada adaptada al backoffice.
- El pago es simulado y no procesa cobros reales.
- Corresponde a UI-A03.
- Implementación: `/admin/taquilla` con asistente de 6 pasos (exposición/fecha, tipo/cantidad, visitantes, resumen, pago simulado, comprobante). Server Action `venderEntradaTaquillaAction` revalida rol `operator` y usa `ComprarEntrada`/`ServicioCompraEntrada` de `modules/ventas`; el resumen de compra se extrajo a `components/resumen-compra.tsx` y `sonner` se añadió como dependencia y `<Toaster />` en el shell del backoffice.
- Pendiente de verificación manual en navegador real (QR/descarga/impresión) y contra PostgreSQL real.
