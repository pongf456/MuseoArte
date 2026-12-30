---
tipo: historia-de-usuario
id: US-009
epica: "E02 — Identidad y acceso"
rol: Usuario del sistema
casos_de_uso: [U01]
prioridad: Must
justificacion_prioridad: "Protege las secciones y acciones administrativas según los cuatro roles definidos y permite finalizar la sesión."
estimacion: 3
dependencias: [US-008]
estado: Completada
sprint: 1
creada: 2026-12-29
---

# US-009 — Cerrar sesión y autorización por rol

**Historia:** Como **Usuario del sistema**, quiero **cerrar sesión y que cada ruta y acción esté protegida según mi rol** para **evitar accesos no autorizados a funciones de otros roles**.

## Precondiciones

- US-008 completada.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `users`, `roles`, `users_roles`; claims del token y mapa de rutas/acciones por rol.
- **Estados o campos clave:** rol(es) del token; cookie de sesión.
- **Reglas/invariantes:** toda ruta `/admin/*` excepto `/admin/login` requiere sesión válida; las acciones de servidor verifican rol en cada petición, no solo la interfaz; un rol no puede invocar acciones de otro; el cierre de sesión elimina la cookie.

## Flujo principal

1. El usuario selecciona «Cerrar sesión».
2. El sistema elimina la cookie de sesión y redirige a `/admin/login`.
3. En cada petición protegida, el servidor verifica la firma y vigencia del JWT y extrae los roles.
4. El sistema comprueba que el rol requerido por la ruta o acción esté presente.
5. Si está autorizado, procesa la solicitud; si no, devuelve acceso denegado.
6. El menú lateral muestra solo las secciones permitidas al rol.

## Flujos alternos / errores

- Si no hay sesión o el token es inválido/expirado, redirigir a `/admin/login`.
- Si el usuario está autenticado pero no tiene el rol requerido, responder con acceso denegado (403) o redirección a una pantalla permitida.
- Si una acción se invoca directamente por URL o petición sin rol adecuado, debe rechazarse igualmente en el servidor.

## Criterios de aceptación

- [x] Dado un usuario autenticado, cuando cierra sesión, entonces la cookie se elimina y es redirigido a `/admin/login`.
- [x] Dado un visitante sin sesión, cuando intenta abrir cualquier ruta `/admin/*` protegida, entonces es redirigido al login.
- [x] Dado un usuario con rol Operador, cuando intenta acceder a una ruta de Curador, entonces el acceso es denegado.
- [x] Dado un rol que no corresponde a una acción de servidor, cuando se invoca directamente, entonces el servidor la rechaza.
- [x] Dado un usuario autenticado, cuando navega por el backoffice, entonces solo ve las secciones de sus roles.

## Notas / riesgos / decisiones pendientes

- El cierre de sesión no invalida el token en servidor (sin lista de revocación); se apoya en expiración y eliminación de cookie.
- Los cambios de roles asignados surten efecto en la siguiente petición con token renovado o nuevo inicio de sesión.
