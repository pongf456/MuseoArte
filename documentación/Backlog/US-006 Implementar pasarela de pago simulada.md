---
tipo: historia-de-usuario
id: US-006
epica: "E01 — Habilitadores técnicos"
rol: Equipo de desarrollo
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "Las compras y reservas incluyen el paso de pago (U48); el simulador permite demostrar aprobación y rechazo sin cobros reales."
estimacion: 3
dependencias: [US-001]
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-006 — Implementar pasarela de pago simulada

**Historia:** Como **Equipo de desarrollo**, quiero **implementar el puerto de pagos con un adaptador simulador que apruebe o rechace cobros** para **completar los flujos de compra y reserva sin conectar con un proveedor externo ni usar datos bancarios reales**.

## Precondiciones

- US-001 completada.
- Puerto `PasarelaPago` y DTO `SolicitudCobro`/`ResultadoPago` definidos en el modelado del sistema.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; puerto `PasarelaPago`, adaptador simulador, DTO de solicitud y resultado.
- **Estados o campos clave:** resultado `approved` o `rejected`; identificador de transacción simulado; monto.
- **Reglas/invariantes:** no se solicitan ni almacenan datos de tarjeta; no hay llamadas a pasarelas externas; un rechazo no persiste el boleto; no se modelan reintentos, timeouts ni idempotencia.

## Flujo principal

1. Definir la interfaz del puerto `PasarelaPago` con el método de cobro y reembolso.
2. Implementar el adaptador simulador que reciba una `SolicitudCobro` y devuelva `ResultadoPago`.
3. Permitir determinar el resultado aprobado o rechazado desde la interfaz o un parámetro de prueba.
4. Devolver un identificador de transacción simulado cuando el pago es aprobado.
5. Implementar el reembolso simulado para la compensación cuando falla la persistencia tras un cobro aprobado.

## Flujos alternos / errores

- Si el pago se rechaza, devolver `rejected` con motivo claro y no guardar el boleto.
- Si ocurre un fallo de persistencia después de un cobro aprobado, invocar el reembolso simulado y devolver error de compensación.
- Si el monto es negativo, rechazar la solicitud con error de validación.

## Criterios de aceptación

- [x] Dado un pago simulado marcado como aprobado, cuando se procesa, entonces devuelve `approved` con identificador de transacción simulado.
- [x] Dado un pago simulado marcado como rechazado, cuando se procesa, entonces devuelve `rejected` y no se crea ningún boleto.
- [x] Dado un cobro aprobado seguido de fallo al guardar, cuando se ejecuta la compensación, entonces se solicita el reembolso simulado y se informa el error.
- [x] Dada la implementación del adaptador, cuando se inspecciona el código, entonces no existe conexión real a proveedores de pago ni solicitud de datos bancarios.

## Notas / riesgos / decisiones pendientes

- Mecanismo concreto para forzar aprobación/rechazo en pruebas (botón o patrón de monto): a definir al implementar.
- La pasarela concreta de producción queda fuera de alcance por decisión del stack.
