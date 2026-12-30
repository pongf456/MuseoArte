---
tipo: historia-de-usuario
id: US-015
epica: "E04 — Compra y reserva en línea"
rol: Visitante / Operador
casos_de_uso: [U52]
prioridad: Must
justificacion_prioridad: "Permite al visitante recuperar su boleto y al operador atender consultas sobre reservas y boletos."
estimacion: 3
dependencias: [US-007, US-013, US-014]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-015 — Consultar reserva o boleto

**Historia:** Como **Visitante u Operador**, quiero **consultar un boleto o reserva existente** para **verificar sus datos, su serial/QR y, si aplica, su visita guiada**.

## Precondiciones

- US-007, US-013 y US-014 completadas.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`, `ticket_types`, `exhibitions`, `tours`, `schedules`, `guides`.
- **Estados o campos clave:** `tickets.id`, `names`, `surnames`, `exhibition_id`, `ticket_type_id`, `tour_id`, `visit_date`, `unit_price`, `final_price`, `purchased_at`; serial/QR.
- **Reglas/invariantes:** el visitante solo accede a un boleto si aporta datos que coinciden (por ejemplo ID + nombres + apellidos o serial); el operador puede buscar y filtrar desde el backoffice; no se muestran datos de otros visitantes sin autorización.

## Flujo principal

1. **Visitante:** accede a `/reservas/consultar` e ingresa el ID del boleto con nombres y apellidos, o su serial/QR.
2. **Operador:** accede a `/admin/reservas` y busca/filtra boletos por ID, nombre, exposición, fecha o tipo.
3. El sistema valida la identidad del visitante o la sesión/autorización del operador.
4. Si coincide, muestra el detalle: exposición, tipo de entrada, precios, fecha de compra, fecha de visita y datos del tour/guía/horario si aplica.
5. Muestra el serial y el código QR del boleto para consulta o impresión.

## Flujos alternos / errores

- Si los datos no coinciden o el boleto no existe, mostrar mensaje genérico sin revelar información.
- Si el serial/QR es inválido o manipulado, rechazar la consulta.
- Si el boleto no tiene `tour_id`, indicar que no incluye visita guiada.
- Si la consulta del operador no tiene resultados, mostrar estado vacío con filtros limpiables.

## Criterios de aceptación

- [ ] Dado un boleto existente y los datos correctos del visitante, cuando consulta, entonces ve el detalle completo con serial y QR.
- [ ] Dados datos que no coinciden, cuando el visitante intenta consultar, entonces el sistema no muestra el boleto.
- [ ] Dado un operador autenticado, cuando busca por nombre, fecha o exposición en `/admin/reservas`, entonces obtiene los boletos que coinciden.
- [ ] Dado un boleto con `tour_id`, cuando se consulta el detalle, entonces se muestra la visita guiada con guía y horario.
- [ ] Dado un boleto sin `tour_id`, cuando se consulta, entonces se indica que no incluye visita guiada.

## Notas / riesgos / decisiones pendientes

- El esquema no incluye un código de reserva adicional; la consulta del visitante puede resolverse con ID + nombres + apellidos o con el serial firmado.
- Corresponde a las pantallas UI-P07 y UI-A04.
