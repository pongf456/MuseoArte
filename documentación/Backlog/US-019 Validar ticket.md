---
tipo: historia-de-usuario
id: US-019
epica: "E05 — Taquilla y operación de visitas"
rol: Operador
casos_de_uso: [U49]
prioridad: Must
justificacion_prioridad: "El control de acceso requiere verificar boletos en la entrada del museo de forma confiable y rápida."
estimacion: 3
dependencias: [US-007, US-008, US-013, US-017]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-019 — Validar ticket

**Historia:** Como **Operador**, quiero **validar un boleto escaneando su código QR o ingresando ID, nombres y apellidos** para **confirmar que el boleto es auténtico y corresponde al visitante antes de permitir el acceso**.

## Precondiciones

- US-007, US-008, US-013 y US-017 completadas.
- Existen boletos emitidos en `tickets`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tickets`, `exhibitions`, `ticket_types`, `tours`, `schedules`.
- **Estados o campos clave:** `tickets.id`, `names`, `surnames`, `visit_date`, `exhibition_id`, `tour_id`; serial firmado.
- **Reglas/invariantes:** el QR contiene el serial firmado por la aplicación; validación por QR verifica firma, existencia del boleto y coincidencia de metadatos; validación manual exige ID + nombres + apellidos coincidentes; comparación de texto normalizada (sin espacios sobrantes y sin distinguir mayúsculas); no modifica el boleto porque el esquema no tiene estado de validación.

## Flujo principal

1. El operador accede a `/admin/validar` o a la pantalla UI-A08.
2. **Vía QR:** escanea el código con la cámara o lector; el sistema obtiene el serial.
3. El sistema verifica la firma del serial con US-007, recupera el boleto y comprueba que sus metadatos coincidan.
4. **Vía manual:** el operador ingresa ID del ticket, nombres y apellidos del visitante.
5. El sistema busca el boleto por ID y compara nombres y apellidos normalizados.
6. Si todo coincide, muestra resultado «Boleto válido» con los datos principales (exposición, fecha, tipo, tour si aplica).
7. Si no coincide, muestra resultado «Boleto inválido» sin revelar datos sensibles.

## Flujos alternos / errores

- Si el QR no puede leerse o el serial tiene formato inválido, indicar que el código no es legible/válido y permitir intentar de nuevo o usar validación manual.
- Si la firma no es válida o fue manipulada, rechazar como inválido.
- Si el boleto no existe, rechazar con mensaje genérico.
- Si el ID existe pero nombres o apellidos no coinciden, rechazar sin mostrar el boleto.
- Si la cámara no está disponible o se deniega el permiso, permitir la validación manual.

## Criterios de aceptación

- [x] Dado un operador autenticado y un boleto con QR válido, cuando escanea el código, entonces el sistema valida la firma y muestra «Boleto válido» con sus datos.
- [x] Dado un QR con serial alterado o firma inválida, cuando se escanea, entonces el sistema lo rechaza.
- [x] Dados ID, nombres y apellidos correctos, cuando se usa la validación manual, entonces el sistema acepta el boleto.
- [x] Dado un ID existente con nombres o apellidos incorrectos, cuando se valida manualmente, entonces el sistema rechaza sin mostrar datos del boleto.
- [x] Dado un código ilegible o cámara no disponible, cuando el operador opta por la vía manual, entonces puede completar la validación manual.
- [x] Dado un usuario sin rol Operador, cuando intenta acceder a la validación, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- `tickets` no tiene campo de estado de validación (`validated_at`/`used`); si se desea impedir reutilización del boleto, se requerirá cambio de esquema. Por ahora la validación es una verificación de autenticidad y coincidencia.
- La lectura de QR en navegador se realizará con `@zxing/browser`; se debe contemplar el permiso de cámara.
- Corresponde a UI-A08; los datos manuales son ID + nombres + apellidos, según decisión del producto.
- Implementación: `/admin/validar` con escaneo QR (`@zxing/browser`) y validación manual (ID + nombres + apellidos normalizados); caso de uso `ValidarBoleto`/`ServicioValidarBoleto` en `modules/ventas` reutilizando serial de US-007 y la acreditación de US-015; resultado inválido genérico sin datos sensibles; ruta y menú del operador actualizados en `lib/admin/permisos-ruta.ts` y `lib/admin/navigation.ts`.
- Pendiente de verificación manual de cámara/QR real en navegador/dispositivo con HTTPS y permisos de cámara.
