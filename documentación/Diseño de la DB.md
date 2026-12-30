# Planteamiento concreto del problema
- **obras de arte**
	- pueden ser **pinturas**, **esculturas**, **fotografías**
	- autor
	- corriente artística
	- año
	- valor asegurado
	- estado de conservación
	- sala de exhibicion / bóveda (ubicación)
	- puede ser propia o prestada
- **Exposiciones temporales**
	- obras propias y prestadas
- **Entradas/tickets**
	- Pueden ser general, estudiante, tercera edad
- **Visitas guiadas**
	- con guias especializados, horarios de trabajo, idiomas especificos
# Entidades
Empezaré identificando las entidades bases y claves primarias (PK), dejaré el uso de las FK luego de establecer las tabla de cardinalidad.
## Obra de arte (artwork)
- id (PK)
- nombre (name)
- autor (author)
- corriente artística (artistic movement)
- tipo (type) (pinturas, esculturas, fotografias)
- año de creación (creation year)
- fecha a mostrar (display date)
- valor asegurado (insured value)
- estado de conservacion (conservation status)
- es propia (is owned) (booleano que indica si la obra es propia)
## Ubicación (location)
- id (PK)
- nombre (name)
- tipo (type) (sala/bóveda)
## Exposición (exhibition)
- id (PK)
- titulo (title)
- tipo (type) (permanente o temporal)
- fecha de inicio (start date) (null si es permanente)
- fecha de cierre (end date) (null si es permanente)
- precio de entrada (ticket price)
## Tipo de ticket (ticket type)
- id (PK)
- etiqueta (tag)
- porcentaje de descuento (discount percentage)
## Boleto de entrada (ticket)
- id (PK)
- nombres (names)
- apellidos (surnames)
- precio unitario (unit price)
- precio final (final price)
## Guía especializado (guide)
- id (PK)
- nombres (names)
- apellidos (surnames)
- idioma (language)
## Horario (schedule)
- id (PK)
- dia (day)
- hora de inicio (start time)
- hora de cierre (end time)

> Nota: el horario representa el bloque semanal de atención. El cupo máximo se modela en la asignación guía-horario (`tours.max_capacity`), no en `schedules`.

# Entidades de autenticación y roles
Estas entidades surgen del modelado del sistema (Fase 3): el diagrama de usuario incorpora el inicio de sesión y los roles Operador, Curador, Encargado de inventario y Guía. Se añadieron tres tablas al esquema original de 14 tablas.

## Rol (role)
- id (PK)
- código (code) (único)
- nombre (name)
- descripción (description)

## Usuario (user)
- id (PK)
- correo electrónico (email) (único)
- hash de contraseña (password_hash)
- nombre completo (full_name)
- activo (is_active)
- fecha de creación (created_at)
- último inicio de sesión (last_login_at)

## Usuario-Rol (users_roles)
- usuario (user_id) (PK, FK)
- rol (role_id) (PK, FK)
- fecha de asignación (assigned_at)

Además, `guides` incorpora `user_id` (FK única a `users.id`) para asociar la identidad de autenticación del guía con su registro de negocio.

# Cardinalidades
Ya con las entidades basicas podemos establecer las cardinalidades, para así obtener las relaciones, propiedades y nuevas entidades resultantes

| location | artwork |
| -------- | ------- |
| 1        | 1       |
| 1        | N       |
| 1        | N       |

| exhibition | artwork |
| ---------- | ------- |
| 1          | N       |
| N          | 1       |
| N          | M       |

| exhibition | location |
| ---------- | -------- |
| 1          | N        |
| N          | 1        |
| N          | M        |

| exhibition | ticket |
| ---------- | ------ |
| 1          | N      |
| 1          | 1      |
| 1          | N      |

| ticket type | ticket |
| ----------- | ------ |
| 1           | N      |
| 1           | 1      |
| 1           | N      |

| guide | ticket |
| ----- | ------ |
| 1     | N      |
| 1     | 1      |
| 1     | N      |

| schedule | ticket |
| -------- | ------ |
| 1        | N      |
| 1        | 1      |
| 1        | N      |

| guide | schedule |
| ----- | -------- |
| 1     | N        |
| N     | 1        |
| N     | M        |

| users | guides |
| ----- | ------ |
| 1     | 0..1   |

| users | users_roles |
| ----- | ----------- |
| 1     | N           |

| roles | users_roles |
| ----- | ----------- |
| 1     | N           |

`users_roles` resuelve la relación N:M entre usuarios y roles.

# Diagrama entidad relación
Ya con la tablas de cardinalidad, procedo a realizar el diagrama entidad relación simplificado

![[erd-diagram.svg]]
# ERD Crow's foot
Utilizando como base el diagrama entidad relación (ERD) simplificado, procedo a realizar el diagrama entidad relación extendido en notación crow's foot. Identifiqué nuevas tablas y relaciones, también refactoricé las propiedades de ciertas entidades para garantizar la escalabilidad.

![[erd-crows-foot-diagram.svg]]

# Diccionario de datos
El [[Diccionario de datos]] detalla, para cada una de las 17 tablas, su nombre lógico y físico, entidades relacionadas, finalidad, atributos, tipos de datos de PostgreSQL y restricciones.
# Scripts de la base de datos
El esquema de la base de datos en PostgreSQL se encuentra en `database/schema.sql`. Incluye la definición de las 17 tablas (las 14 de negocio más `roles`, `users` y `users_roles`), claves primarias, claves foráneas, restricciones `CHECK`, restricciones únicas, índices y comentarios. El catálogo fijo de roles se siembra mediante `database/seed.sql`; el usuario inicial y los catálogos por defecto (3 tipos de entrada e idiomas), además de un catálogo demo determinista (ubicaciones, museos externos, obras, exposiciones y asociaciones), se cargan con el seeding idempotente implementado en el Sprint 0 de la fase 5 (Drizzle ORM, `database/seed.ts`). También se anexa el [[Mantenimiento y respaldo]].
