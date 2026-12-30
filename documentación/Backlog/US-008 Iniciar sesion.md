---
tipo: historia-de-usuario
id: US-008
epica: "E02 — Identidad y acceso"
rol: Usuario del sistema (Operador, Curador, Encargado de inventario, Guía)
casos_de_uso: [U01]
prioridad: Must
justificacion_prioridad: "Es la puerta de entrada al backoffice y habilita todas las operaciones internas con control por roles."
estimacion: 3
dependencias: [US-002, US-004, US-005]
estado: Completada
sprint: 1
creada: 2026-12-29
---

# US-008 — Iniciar sesión

**Historia:** Como **Usuario del sistema**, quiero **iniciar sesión con mi correo y contraseña** para **acceder al backoffice con los permisos de mis roles**.

## Precondiciones

- US-002, US-004 y US-005 completadas.
- Existe al menos un usuario activo con roles asignados en `users_roles`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `users`, `roles`, `users_roles`.
- **Estados o campos clave:** `users.email` (único), `users.password_hash`, `users.is_active`, `users.last_login_at`; cookie de sesión con JWT firmado.
- **Reglas/invariantes:** correo único; contraseña verificada con argon2; usuario inactivo no inicia sesión; token firmado con `jose`, cookie `httpOnly`, `Secure` y `SameSite`; se actualiza `last_login_at`; mensaje de error genérico ante credenciales inválidas.

## Flujo principal

1. El usuario accede a `/admin/login` e ingresa correo y contraseña.
2. El sistema valida formato de los campos.
3. Busca el usuario por correo y verifica que esté activo.
4. Verifica la contraseña contra `password_hash` con argon2.
5. Obtiene los roles del usuario desde `users_roles` y `roles`.
6. Emite un JWT firmado con identidad y roles, lo guarda en cookie segura y actualiza `last_login_at`.
7. Redirige a `/admin`, donde el panel y el menú se muestran según los roles.

## Flujos alternos / errores

- Si el correo no existe o la contraseña no coincide, mostrar error genérico y no indicar cuál falló.
- Si el usuario está inactivo, rechazar el acceso con mensaje claro.
- Si faltan campos o el correo tiene formato inválido, mostrar validación junto al campo.
- Si el usuario autenticado no tiene roles, denegar acceso al backoffice.

## Criterios de aceptación

- [x] Dado un usuario activo con credenciales válidas, cuando se autentica, entonces accede a `/admin` y ve el menú de sus roles.
- [x] Dado un usuario con contraseña incorrecta o inexistente, cuando intenta ingresar, entonces recibe un error genérico sin revelar si el correo existe.
- [x] Dado un usuario inactivo, cuando intenta ingresar, entonces el acceso es rechazado.
- [x] Dado un inicio de sesión exitoso, cuando se inspecciona la cookie, entonces es `httpOnly`, `Secure` y `SameSite`, y contiene un JWT firmado.
- [x] Dado un inicio de sesión exitoso, cuando se revisa `users.last_login_at`, entonces se actualizó con la fecha y hora actual.

## Notas / riesgos / decisiones pendientes

- No se implementa revocación de sesiones en servidor; el cierre de sesión se cubre en US-009.
- No existe caso de uso de recuperación de contraseña ni de autoregistro; los usuarios se aprovisionan por seed o administración de base de datos.
- La duración de la sesión se define al implementar (valor propuesto: 8 horas).
