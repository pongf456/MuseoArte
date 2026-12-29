# Diccionario de datos

**Sistema:** MuseoArte — Sistema de gestión para Museos y Galerías de Arte  
**Motor de base de datos:** PostgreSQL  
**Script de referencia:** `database/schema.sql`  
**Datos semilla:** `database/seed.sql` (catálogo de roles; el usuario inicial se incorporará posteriormente)

Convenciones de la plantilla:

- **Nombre de la tabla (lógico):** nombre descriptivo en español.
- **Nombre de la tabla (físico):** nombre real de la tabla en PostgreSQL.
- **Tipo de Dato / Tamaño:** tipos de PostgreSQL. El tamaño se indica en `VARCHAR(n)` y en `NUMERIC(p,s)` como `p,s`; en tipos que no lo requieren queda vacío.
- Los identificadores `id` son `INTEGER GENERATED ALWAYS AS IDENTITY` (autoincrementales).
- Las restricciones compuestas, los valores por defecto y las acciones `ON DELETE` se indican en las notas de cada tabla.

---

## 1. locations — Ubicación

**Nombre de la tabla (lógico):** Ubicación  
**Nombre de la tabla (físico):** `locations`  
**Entidades relacionadas:** `artworks`  
**Finalidad de la entidad:** Almacenar las salas de exhibición y bóvedas del museo donde se encuentran las obras de arte.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único de la ubicación; generado automáticamente (IDENTITY). |
| `name` | VARCHAR | 100 | | | X | X | | Nombre de la sala de exhibición o bóveda. |
| `type` | VARCHAR | 20 | | | | X | `IN ('room', 'vault')` | Tipo de ubicación: sala de exhibición (`room`) o bóveda (`vault`). |

*Notas:* PK `id`. `name` es único (`uq_locations_name`).

---

## 2. external_museums — Museo externo

**Nombre de la tabla (lógico):** Museo externo  
**Nombre de la tabla (físico):** `external_museums`  
**Entidades relacionadas:** `artworks`, `loan_agreements`  
**Finalidad de la entidad:** Registrar los museos externos que prestan obras al museo mediante convenios temporales.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del museo externo; generado automáticamente (IDENTITY). |
| `name` | VARCHAR | 150 | | | X | X | | Nombre del museo externo. |

*Notas:* PK `id`. `name` es único (`uq_external_museums_name`).

---

## 3. artworks — Obra de arte

**Nombre de la tabla (lógico):** Obra de arte  
**Nombre de la tabla (físico):** `artworks`  
**Entidades relacionadas:** `locations`, `external_museums`, `exhibitions_artworks`, `loan_items`  
**Finalidad de la entidad:** Mantener el inventario detallado de las obras de arte, tanto propias como prestadas, con su información artística, valor y ubicación.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único de la obra de arte; generado automáticamente (IDENTITY). |
| `location_id` | INTEGER | | | X | | X | | Ubicación actual de la obra. FK a `locations(id)`. |
| `owner_museum_id` | INTEGER | | | X | | | | Museo externo propietario de la obra. FK a `external_museums(id)`; `NULL` si la obra es propia. |
| `name` | VARCHAR | 200 | | | | X | | Título o nombre de la obra. |
| `type` | VARCHAR | 20 | | | | X | `IN ('painting', 'sculpture', 'photography')` | Tipo de obra: pintura, escultura o fotografía. |
| `author` | VARCHAR | 150 | | | | X | | Autor de la obra. |
| `conservation_status` | VARCHAR | 30 | | | | X | | Estado de conservación de la obra. |
| `creation_year` | SMALLINT | | | | | X | `BETWEEN 1 AND 9999` | Año de creación de la obra. |
| `display_date` | DATE | | | | | | | Fecha de exhibición o muestra de la obra. |
| `is_owned` | BOOLEAN | | | | | X | Ver nota | Indica si la obra es propia (`TRUE`) o prestada (`FALSE`). |
| `insured_value` | NUMERIC | 12,2 | | | | X | `>= 0` | Valor asegurado de la obra. |
| `artistic_movement` | VARCHAR | 100 | | | | X | | Corriente artística a la que pertenece la obra. |

*Notas:*
- PK `id`.
- FK `location_id` → `locations(id)` con `ON DELETE RESTRICT`.
- FK `owner_museum_id` → `external_museums(id)` con `ON DELETE RESTRICT`.
- Check de consistencia de propiedad: `(is_owned AND owner_museum_id IS NULL) OR (NOT is_owned AND owner_museum_id IS NOT NULL)`.

---

## 4. exhibitions — Exposición

**Nombre de la tabla (lógico):** Exposición  
**Nombre de la tabla (físico):** `exhibitions`  
**Entidades relacionadas:** `tickets`, `exhibitions_artworks`, `loan_agreements`  
**Finalidad de la entidad:** Registrar las exposiciones permanentes y temporales que organiza el museo, con sus fechas y precio base de entrada.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único de la exposición; generado automáticamente (IDENTITY). |
| `title` | VARCHAR | 200 | | | | X | | Título de la exposición. |
| `type` | VARCHAR | 20 | | | | X | `IN ('permanent', 'temporary')` | Tipo de exposición: permanente o temporal. |
| `start_date` | DATE | | | | | | | Fecha de inicio de la exposición temporal; `NULL` si es permanente. |
| `end_date` | DATE | | | | | | | Fecha de cierre de la exposición temporal; `NULL` si es permanente. |
| `ticket_price` | NUMERIC | 10,2 | | | | X | `>= 0` | Precio base de la entrada para la exposición. |

*Notas:*
- PK `id`.
- Check de consistencia de fechas: `(type = 'permanent' AND start_date IS NULL AND end_date IS NULL) OR (type = 'temporary' AND start_date IS NOT NULL AND end_date IS NOT NULL AND end_date > start_date)`.

---

## 5. ticket_types — Tipo de entrada

**Nombre de la tabla (lógico):** Tipo de entrada  
**Nombre de la tabla (físico):** `ticket_types`  
**Entidades relacionadas:** `tickets`  
**Finalidad de la entidad:** Definir los tipos de entrada disponibles y el porcentaje de descuento que aplica cada uno.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del tipo de entrada; generado automáticamente (IDENTITY). |
| `tag` | VARCHAR | 50 | | | X | X | | Etiqueta del tipo de entrada (general, estudiante, tercera edad, etc.). |
| `discount_percentage` | NUMERIC | 5,2 | | | | X | `BETWEEN 0 AND 100` | Porcentaje de descuento aplicado sobre el precio unitario. |

*Notas:* PK `id`. `tag` es único (`uq_ticket_types_tag`).

---

## 6. tickets — Boleto de entrada

**Nombre de la tabla (lógico):** Boleto de entrada  
**Nombre de la tabla (físico):** `tickets`  
**Entidades relacionadas:** `exhibitions`, `ticket_types`, `tours`  
**Finalidad de la entidad:** Registrar las entradas vendidas y las reservas de visitas guiadas, incluyendo al visitante, precios y fecha de compra.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del boleto; generado automáticamente (IDENTITY). |
| `exhibition_id` | INTEGER | | | X | | X | | Exposición a la que corresponde la entrada. FK a `exhibitions(id)`. |
| `ticket_type_id` | INTEGER | | | X | | X | | Tipo de entrada comprada. FK a `ticket_types(id)`. |
| `tour_id` | INTEGER | | | X | | | | Visita guiada reservada. FK a `tours(id)`; `NULL` si no incluye visita guiada. |
| `names` | VARCHAR | 100 | | | | X | | Nombres del visitante. |
| `surnames` | VARCHAR | 100 | | | | X | | Apellidos del visitante. |
| `unit_price` | NUMERIC | 10,2 | | | | X | `>= 0` | Precio unitario de la entrada antes del descuento. |
| `final_price` | NUMERIC | 10,2 | | | | X | `>= 0` y `<= unit_price` | Precio final pagado por la entrada. |
| `purchased_at` | TIMESTAMP WITH TIME ZONE | | | | | X | | Fecha y hora de compra o reserva de la entrada. |
| `visit_date` | DATE | | | | | X | | Fecha de visita asociada a la entrada. |

*Notas:*
- PK `id`.
- `purchased_at` por defecto `CURRENT_TIMESTAMP`.
- FK `exhibition_id`, `ticket_type_id` y `tour_id` con `ON DELETE RESTRICT`.
- Check de precios: `unit_price >= 0 AND final_price >= 0 AND final_price <= unit_price`.

---

## 7. guides — Guía especializado

**Nombre de la tabla (lógico):** Guía especializado  
**Nombre de la tabla (físico):** `guides`  
**Entidades relacionadas:** `users`, `tours`, `guides_languages`  
**Finalidad de la entidad:** Registrar los guías especializados que realizan las visitas guiadas y vincularlos con su usuario del sistema.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del guía; generado automáticamente (IDENTITY). |
| `user_id` | INTEGER | | | X | X | X | | Usuario del sistema asociado al guía. FK a `users(id)`; relación 1:1. |
| `names` | VARCHAR | 100 | | | | X | | Nombres del guía. |
| `surnames` | VARCHAR | 100 | | | | X | | Apellidos del guía. |

*Notas:*
- PK `id`.
- FK `user_id` → `users(id)` con `ON DELETE RESTRICT`.
- `user_id` es único (`uq_guides_user_id`) para garantizar la relación 1:1 entre usuario y guía.

---

## 8. schedules — Horario

**Nombre de la tabla (lógico):** Horario  
**Nombre de la tabla (físico):** `schedules`  
**Entidades relacionadas:** `tours`  
**Finalidad de la entidad:** Definir los horarios semanales en los que se pueden realizar las visitas guiadas.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del horario; generado automáticamente (IDENTITY). |
| `day` | SMALLINT | | | | | X | `BETWEEN 1 AND 7` | Día de la semana en formato ISO 8601: 1 = lunes ... 7 = domingo. |
| `start_time` | TIME | | | | | X | | Hora de inicio del horario. |
| `end_time` | TIME | | | | | X | | Hora de finalización del horario. |

*Notas:*
- PK `id`.
- Check de horario: `end_time > start_time`.

---

## 9. languages — Idioma

**Nombre de la tabla (lógico):** Idioma  
**Nombre de la tabla (físico):** `languages`  
**Entidades relacionadas:** `guides_languages`  
**Finalidad de la entidad:** Registrar los idiomas en los que se pueden realizar las visitas guiadas.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del idioma; generado automáticamente (IDENTITY). |
| `tag` | VARCHAR | 30 | | | X | X | | Nombre o código del idioma. |

*Notas:* PK `id`. `tag` es único (`uq_languages_tag`).

---

## 10. tours — Visita guiada

**Nombre de la tabla (lógico):** Visita guiada  
**Nombre de la tabla (físico):** `tours`  
**Entidades relacionadas:** `guides`, `schedules`, `tickets`  
**Finalidad de la entidad:** Combinar un guía con un horario para ofertar una visita guiada con su cupo máximo de visitantes.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único de la visita guiada; generado automáticamente (IDENTITY). |
| `guide_id` | INTEGER | | | X | | X | | Guía asignado a la visita. FK a `guides(id)`. |
| `schedule_id` | INTEGER | | | X | | X | | Horario asignado a la visita. FK a `schedules(id)`. |
| `max_capacity` | INTEGER | | | | | X | `> 0` | Cupo máximo de visitantes para la visita. |

*Notas:*
- PK `id`.
- Restricción única compuesta `(guide_id, schedule_id)` (`uq_tours_guide_schedule`).
- FK `guide_id` y `schedule_id` con `ON DELETE RESTRICT`.

---

## 11. exhibitions_artworks — Exposición-Obra

**Nombre de la tabla (lógico):** Exposición-Obra  
**Nombre de la tabla (físico):** `exhibitions_artworks`  
**Entidades relacionadas:** `exhibitions`, `artworks`  
**Finalidad de la entidad:** Relacionar las exposiciones con las obras de arte que las componen.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `exhibition_id` | INTEGER | | X | X | | X | | Exposición asociada. FK a `exhibitions(id)`; parte de la PK compuesta. |
| `artwork_id` | INTEGER | | X | X | | X | | Obra asociada. FK a `artworks(id)`; parte de la PK compuesta. |

*Notas:*
- PK compuesta `(exhibition_id, artwork_id)`.
- Ambas FK con `ON DELETE CASCADE`.

---

## 12. guides_languages — Guía-Idioma

**Nombre de la tabla (lógico):** Guía-Idioma  
**Nombre de la tabla (físico):** `guides_languages`  
**Entidades relacionadas:** `guides`, `languages`  
**Finalidad de la entidad:** Relacionar los guías con los idiomas que dominan.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `guide_id` | INTEGER | | X | X | | X | | Guía asociado. FK a `guides(id)`; parte de la PK compuesta. |
| `language_id` | INTEGER | | X | X | | X | | Idioma asociado. FK a `languages(id)`; parte de la PK compuesta. |

*Notas:*
- PK compuesta `(guide_id, language_id)`.
- Ambas FK con `ON DELETE CASCADE`.

---

## 13. loan_agreements — Convenio temporal

**Nombre de la tabla (lógico):** Convenio temporal  
**Nombre de la tabla (físico):** `loan_agreements`  
**Entidades relacionadas:** `external_museums`, `exhibitions`, `loan_items`  
**Finalidad de la entidad:** Registrar los convenios temporales de préstamo de obras entre MuseoArte y los museos externos para una exposición temporal.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del convenio temporal; generado automáticamente (IDENTITY). |
| `external_museum_id` | INTEGER | | | X | | X | | Museo externo que presta las obras. FK a `external_museums(id)`. |
| `exhibition_id` | INTEGER | | | X | | X | | Exposición temporal amparada por el convenio. FK a `exhibitions(id)`. |
| `status` | VARCHAR | 20 | | | | X | `IN ('requested', 'approved', 'rejected', 'formalized', 'closed')` | Estado del convenio. |
| `start_date` | DATE | | | | | X | | Fecha de inicio del préstamo. |
| `end_date` | DATE | | | | | X | | Fecha de finalización del préstamo. |
| `signed_at` | DATE | | | | | | Ver nota | Fecha de formalización del convenio. |

*Notas:*
- PK `id`.
- Restricción única compuesta `(exhibition_id, external_museum_id)` (`uq_loan_agreements_exhibition_museum`).
- `status` por defecto `'requested'`.
- FK `external_museum_id` y `exhibition_id` con `ON DELETE RESTRICT`.
- Check de fechas: `end_date > start_date`.
- Check de firma: `(status IN ('formalized', 'closed') AND signed_at IS NOT NULL) OR (status IN ('requested', 'approved', 'rejected') AND signed_at IS NULL)`.

---

## 14. loan_items — Obra de convenio

**Nombre de la tabla (lógico):** Obra de convenio  
**Nombre de la tabla (físico):** `loan_items`  
**Entidades relacionadas:** `loan_agreements`, `artworks`  
**Finalidad de la entidad:** Registrar las obras que ampara cada convenio temporal y el estado de cada una durante el préstamo.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `loan_agreement_id` | INTEGER | | X | X | | X | | Convenio temporal. FK a `loan_agreements(id)`; parte de la PK compuesta. |
| `artwork_id` | INTEGER | | X | X | | X | | Obra prestada. FK a `artworks(id)`; parte de la PK compuesta. |
| `status` | VARCHAR | 20 | | | | X | `IN ('requested', 'in_transit', 'received', 'verified', 'returned', 'rejected')` | Estado de la obra dentro del préstamo. |
| `received_at` | TIMESTAMP WITH TIME ZONE | | | | | | | Fecha y hora de recepción de la obra. |
| `returned_at` | TIMESTAMP WITH TIME ZONE | | | | | | | Fecha y hora de devolución de la obra. |

*Notas:*
- PK compuesta `(loan_agreement_id, artwork_id)`.
- `status` por defecto `'requested'`.
- FK `loan_agreement_id` con `ON DELETE CASCADE`; FK `artwork_id` con `ON DELETE RESTRICT`.
- Check de estado y fechas: `requested`/`in_transit`/`rejected` sin fechas; `received`/`verified` con `received_at` y sin `returned_at`; `returned` con ambas fechas y `returned_at >= received_at`.

---

## 15. roles — Rol

**Nombre de la tabla (lógico):** Rol  
**Nombre de la tabla (físico):** `roles`  
**Entidades relacionadas:** `users_roles`  
**Finalidad de la entidad:** Definir el catálogo fijo de roles del sistema: operador, curador, encargado de inventario y guía.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del rol; generado automáticamente (IDENTITY). |
| `code` | VARCHAR | 30 | | | X | X | `IN ('operator', 'curator', 'inventory_manager', 'guide')` | Código único del rol. |
| `name` | VARCHAR | 60 | | | | X | | Nombre legible del rol. |
| `description` | VARCHAR | 200 | | | | | | Descripción opcional de las responsabilidades del rol. |

*Notas:*
- PK `id`.
- `code` es único (`uq_roles_code`).
- Check de códigos permitidos (`chk_roles_code`).
- El catálogo se carga mediante `database/seed.sql`; no se contemplan roles adicionales en el sistema.

---

## 16. users — Usuario

**Nombre de la tabla (lógico):** Usuario  
**Nombre de la tabla (físico):** `users`  
**Entidades relacionadas:** `users_roles`, `guides`  
**Finalidad de la entidad:** Almacenar las credenciales y el estado de las cuentas que se autentican en el sistema.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `id` | INTEGER | | X | | | X | | Identificador único del usuario; generado automáticamente (IDENTITY). |
| `email` | VARCHAR | 150 | | | X | X | Ver nota | Correo electrónico único usado como identificador de inicio de sesión. |
| `password_hash` | VARCHAR | 255 | | | | X | | Hash de la contraseña (Argon2id o bcrypt; nunca en texto plano). |
| `full_name` | VARCHAR | 200 | | | | X | | Nombre completo del usuario. |
| `is_active` | BOOLEAN | | | | | X | | Indica si la cuenta está activa (`TRUE`) o deshabilitada (`FALSE`). |
| `created_at` | TIMESTAMP WITH TIME ZONE | | | | | X | | Fecha y hora de creación de la cuenta. |
| `last_login_at` | TIMESTAMP WITH TIME ZONE | | | | | | | Fecha y hora del último inicio de sesión. |

*Notas:*
- PK `id`.
- `email` es único (`uq_users_email`).
- Check de correo normalizado: `email = lower(btrim(email)) AND email <> ''`.
- `is_active` por defecto `TRUE`.
- `created_at` por defecto `CURRENT_TIMESTAMP`.
- Las contraseñas se almacenan únicamente como hash; los usuarios se deshabilitan con `is_active = FALSE` preferentemente en lugar de eliminarse.
- El usuario inicial se incorporará al script de seeding en una etapa posterior.

---

## 17. users_roles — Usuario-Rol

**Nombre de la tabla (lógico):** Usuario-Rol  
**Nombre de la tabla (físico):** `users_roles`  
**Entidades relacionadas:** `users`, `roles`  
**Finalidad de la entidad:** Asignar uno o más roles del sistema a cada usuario.

| Nombre Columna | Tipo de Dato | Tamaño | PK | FK | Único | Not Null | Check | Descripción |
|---|---|---|---|---|---|---|---|---|
| `user_id` | INTEGER | | X | X | | X | | Usuario asociado. FK a `users(id)`; parte de la PK compuesta. |
| `role_id` | INTEGER | | X | X | | X | | Rol asignado. FK a `roles(id)`; parte de la PK compuesta. |
| `assigned_at` | TIMESTAMP WITH TIME ZONE | | | | | X | | Fecha y hora de asignación del rol. |

*Notas:*
- PK compuesta `(user_id, role_id)`.
- FK `user_id` con `ON DELETE CASCADE`; FK `role_id` con `ON DELETE RESTRICT`.
- `assigned_at` por defecto `CURRENT_TIMESTAMP`.
