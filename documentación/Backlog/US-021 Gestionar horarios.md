---
tipo: historia-de-usuario
id: US-021
epica: "E05 — Taquilla y operación de visitas"
rol: Operador
casos_de_uso: [U09, U54]
prioridad: Must
justificacion_prioridad: "Los horarios son los bloques base para programar tours y para que el guía seleccione sus bloques de trabajo."
estimacion: 3
dependencias: [US-008]
estado: Completada
sprint: 3
creada: 2026-12-29
---

# US-021 — Gestionar horarios

**Historia:** Como **Operador**, quiero **registrar y consultar los horarios de atención de visitas guiadas** para **definir los bloques semanales sobre los que se programan tours y trabajan los guías**.

## Precondiciones

- US-008 completada.
- El operador tiene sesión activa con rol `operator`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `schedules`.
- **Estados o campos clave:** `day` (1–7 ISO: 1 lunes … 7 domingo), `start_time`, `end_time`.
- **Reglas/invariantes:** `day` entre 1 y 7; `end_time > start_time`; el horario es un bloque semanal recurrente, no una fecha puntual; el cupo se define en `tours.max_capacity`, no en `schedules`.

## Flujo principal

1. El operador accede a `/admin/horarios` (UI-A06).
2. El sistema lista los horarios registrados (U54) ordenados por día y hora.
3. El operador selecciona «Registrar horario» (U09).
4. Ingresa día de la semana, hora de inicio y hora de fin.
5. El sistema valida rango de día y que fin sea posterior al inicio.
6. Guarda el horario y lo muestra en el listado.

## Flujos alternos / errores

- Si el día está fuera de 1–7, rechazar con validación.
- Si la hora de fin es menor o igual a la de inicio, rechazar con mensaje claro.
- Si faltan campos, mostrar validación junto al campo.
- Si no existen horarios, mostrar estado vacío en el listado.

## Criterios de aceptación

- [ ] Dado un operador autenticado, cuando registra un horario con día válido y `end_time > start_time`, entonces se guarda en `schedules` y aparece en la lista.
- [ ] Dado un horario con día 0 u 8, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dado un horario con hora de fin menor o igual a la de inicio, cuando se intenta guardar, entonces el sistema lo rechaza.
- [ ] Dado un operador autenticado, cuando consulta `/admin/horarios`, entonces ve todos los horarios ordenados.
- [ ] Dado un usuario sin rol Operador, cuando intenta gestionar horarios, entonces el sistema lo rechaza.

## Notas / riesgos / decisiones pendientes

- El esquema no impone unicidad en `(day, start_time, end_time)`; debe decidirse si se permiten horarios duplicados o si se valida en la aplicación.
- No hay casos de uso de actualización o eliminación de horarios; la historia cubre registro y consulta (U09 y U54).
- Corresponde a UI-A06.
