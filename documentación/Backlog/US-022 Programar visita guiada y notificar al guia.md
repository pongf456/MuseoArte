---
tipo: historia-de-usuario
id: US-022
epica: "E05 — Taquilla y operación de visitas"
rol: Operador
casos_de_uso: [U07, U51, U53, U54]
prioridad: Must
justificacion_prioridad: "Permite ofertar visitas guiadas combinando guía, horario y cupo, y avisar al guía de su asignación."
estimacion: 5
dependencias: [US-008, US-020, US-021]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-022 — Programar visita guiada y notificar al guía

**Historia:** Como **Operador**, quiero **programar una visita guiada combinando un guía, un horario y un cupo máximo, y notificar al guía** para **dejar disponibles tours reservables por los visitantes**.

## Precondiciones

- US-008, US-020 y US-021 completadas.
- Existen guías registrados (con sus idiomas) y horarios definidos en `schedules`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `tours`, `guides`, `schedules`.
- **Estados o campos clave:** `tours.guide_id`, `schedule_id`, `max_capacity`; guía y horario existentes.
- **Reglas/invariantes:** `max_capacity > 0`; un guía no puede repetir el mismo horario (`uq_tours_guide_schedule`); guía y horario deben existir; la notificación al guía (U51) se dispara al programar el tour.

## Flujo principal

1. El operador accede a `/admin/visitas-guiadas` (UI-A07).
2. Consulta los guías disponibles (U53) y elige uno.
3. Consulta los horarios disponibles (U54) y elige uno.
4. Ingresa el cupo máximo de la visita.
5. El sistema valida existencia, cupo > 0 y que el guía no tenga ya ese horario.
6. Guarda el tour en `tours` y lo lista como visita programada.
7. El sistema notifica al guía (U51) y el tour queda visible en sus visitas asignadas.

## Flujos alternos / errores

- Si el guía ya tiene un tour en ese horario, rechazar con mensaje claro.
- Si el cupo es menor o igual a cero, mostrar validación.
- Si no hay guías o horarios disponibles, mostrar estado vacío y enlaces a sus respectivas gestiones.
- Si la notificación falla, el tour se guarda igualmente y se registra el fallo para aviso.

## Criterios de aceptación

- [ ] Dado un guía y un horario existentes, cuando el operador programa un tour con cupo > 0, entonces se crea el registro en `tours`.
- [ ] Dado un guía que ya tiene ese horario asignado, cuando se intenta programar otro tour, entonces el sistema lo rechaza.
- [ ] Dado un cupo menor o igual a cero, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dado un tour programado, cuando el guía consulta sus visitas asignadas, entonces el tour aparece visible como notificado.
- [ ] Dado un usuario sin rol Operador, cuando intenta programar visitas, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- No existe tabla de notificaciones ni servicio de correo en el stack; la notificación U51 se asume como aviso visible en la aplicación (Mis visitas). Definir si se requiere correo externo.
- Corresponde a UI-A07 y a los includes U53, U54 y U51.
- Si el guía puede crear sus propios tours mediante US-042, ambos flujos comparten la restricción de unicidad guía-horario.
