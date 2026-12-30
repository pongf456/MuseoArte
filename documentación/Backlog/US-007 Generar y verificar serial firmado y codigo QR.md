---
tipo: historia-de-usuario
id: US-007
epica: "E01 — Habilitadores técnicos"
rol: Sistema
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "Todo boleto emitido debe tener un serial verificable y un QR; es requisito para comprobantes y para la validación por QR de U49."
estimacion: 5
dependencias: [US-002]
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-007 — Generar y verificar serial firmado y código QR

**Historia:** Como **Sistema**, quiero **generar un serial firmado por la aplicación a partir de los metadatos del boleto y su código QR, y verificar su firma al validarlo** para **garantizar autenticidad e integridad del boleto sin exponer los datos personales en el QR**.

## Precondiciones

- US-002 completada.
- Secreto de firma disponible en variable de entorno (`TICKET_SIGNING_SECRET`).

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`; utilidades de firma y generación de QR.
- **Estados o campos clave:** metadatos firmados: `id`, `names`, `surnames`, `exhibition_id`, `ticket_type_id`, `tour_id`, `visit_date`, `purchased_at`; serial y firma HMAC-SHA256.
- **Reglas/invariantes:** serial determinístico y regenerable desde la fila de `tickets`; el QR contiene exactamente el serial; el QR no expone los metadatos en texto legible; la firma se compara en tiempo constante; sin cambios de esquema.

## Flujo principal

1. Al emitir un boleto, construir la representación canónica de sus metadatos.
2. Calcular HMAC-SHA256 con el secreto de la aplicación.
3. Formar el serial con el `id` del boleto y la firma (por ejemplo `MA-{id}-{firmaBase64Url}`).
4. Generar el código QR cuyo contenido es exactamente el serial.
5. Al recibir un serial, separar el identificador, recuperar el boleto de `tickets`, recalcular la firma y compararla en tiempo constante.
6. Devolver el boleto y sus metadatos si la firma es válida; rechazar en caso contrario.

## Flujos alternos / errores

- Si falta el secreto de firma, el sistema no debe iniciar y debe registrar el error.
- Si el serial tiene formato inválido, la firma no coincide o el boleto no existe, devolver resultado inválido.
- Si los datos del boleto fueron alterados en la base, la firma recalculada no coincidirá y la validación fallará.

## Criterios de aceptación

- [x] Dado un boleto emitido, cuando se genera dos veces su serial, entonces el valor es idéntico en ambos casos.
- [x] Dado el código QR generado, cuando se decodifica, entonces su contenido es exactamente el serial del boleto.
- [x] Dado un serial válido, cuando se verifica con el boleto correspondiente, entonces el sistema acepta la firma y devuelve los metadatos.
- [x] Dado un serial con un solo carácter alterado, cuando se verifica, entonces el sistema lo rechaza.
- [x] Dado el contenido del QR, cuando se inspecciona, entonces no contiene nombres, apellidos ni otros metadatos en texto legible.

## Notas / riesgos / decisiones pendientes

- La rotación del secreto invalida los QR emitidos previamente; se debe documentar el procedimiento de rotación.
- Como el serial es determinístico, cualquier cambio posterior en los metadatos del boleto invalida su serial; los boletos no deben editarse tras su emisión.
- Librerías propuestas: `qrcode` para generación y `@zxing/browser` para lectura en el backoffice.
