# Casos de uso del cliente
En este caso, el cliente es aquel para el cual la empresa produce valor. Estos casos de uso reflejan el sistema en relación con el cliente y parte del sistema online accesible para el mismo.
![[client-use-cases-diagram.svg]]
# Casos de uso del usuario
El usuario representa a cualquiera de los roles y posteriores en el sistema, que desee autenticarse para obtener los privilegios de los roles reflejados. Esta es una parte del sisema reservada, exclusiva de la vista en relación con el Cliente y la venta/reserva de tickets online.
![[user-use-cases-diagram.svg]]
# Casos de uso del operador
![[operator-use-cases-diagram.svg]]
# Caso de uso del curador
![[healer-use-cases.svg]]
# Casos de uso del encargado de inventario
![[inventory-manager-use-cases-diagram.svg]]
# Casos de uso del guía
![[guide-use-cases-diagram.svg]]

# Tablas derivadas del modelado del sistema
El modelado de los actores y de la autenticación (caso de uso **Iniciar sesión** y roles Operador, Curador, Encargado de inventario y Guía) introdujo nuevas tablas en el esquema de la base de datos:

- **`roles`**: catálogo fijo de los cuatro roles del sistema.
- **`users`**: cuentas de usuario con credenciales y estado de actividad.
- **`users_roles`**: asignación N:M de roles a usuarios.
- **`guides.user_id`**: clave foránea única que vincula al guía con su usuario del sistema (relación 1:1).

Con estos cambios, el esquema pasa de 14 a 17 tablas. El catálogo de roles se siembra mediante `database/seed.sql`; el usuario inicial, los catálogos por defecto también se cargan con el seed idempotente implementado en el Sprint 0 (`database/seed.ts`), que además incluye el catálogo demo determinista de ubicaciones, museos externos, obras, exposiciones y asociaciones. El diagrama ERD actualizado (`erd-crows-foot-diagram.svg`) y el [[Diccionario de datos]] reflejan estas nuevas tablas y relaciones.

# Diagramas del modelado del sistema

El sistema es lo suficientemente extenso como para que un único diagrama de cada tipo resulte ilegible si intenta cubrirlo todo. Por eso se seleccionó **un caso de uso crítico por diagrama** y una **porción arquitectónica representativa** para las clases. Los tres diagramas se complementan: la secuencia muestra la interacción del flujo comercial, la actividad muestra el proceso de mayor complejidad entre actores y el diagrama de clases muestra cómo se estructura el módulo que implementa el flujo comercial.

| Diagrama | Caso de uso o porción | Criterio de selección | Fuente editable |
|---|---|---|---|
| Secuencia | **Comprar entrada** (canal web) | Es el flujo de valor principal; involucra validación de exposición, precio con descuento, pasarela de pagos y persistencia. | [system-sequence-purchase-ticket.drawio](diagramas/system-sequence-purchase-ticket.drawio) |
| Actividad | **Gestionar convenios temporales** (flujo completo) | Es el proceso con más actores, decisiones y estados; cruza curador, encargado de inventario, sistema y museo externo. | [system-activity-manage-loan-agreement.drawio](diagramas/system-activity-manage-loan-agreement.drawio) |
| Clases | **Módulo Ventas**, dentro del mapa de módulos | Permite mostrar arquitectura hexagonal modular real sin convertir el diagrama en una copia del ERD. | [system-class-diagram.drawio](diagramas/system-class-diagram.drawio) |

## Diagrama de secuencia — Comprar entrada (canal web)

![[system-sequence-purchase-ticket.svg]]

El diagrama modela el camino principal y tres situaciones alternativas: exposición no vendible, pago rechazado y fallo de persistencia después de un cobro aprobado. Las líneas de vida de los puertos son lógicas; sus adaptadores concretos se describen en el diagrama de clases.

**Condiciones:** la exposición debe existir y ser vendible para la fecha de visita, el tipo de entrada debe existir y el cliente debe aportar un medio de pago tokenizado. La validación de disponibilidad se refiere a existencia y vigencia de la exposición, no a cupo, porque el esquema no define cupo para exposiciones.

**Flujo principal:**

1. El cliente envía la solicitud; `ControladorVentas` la transforma en `ComandoCompraEntrada` y llama a `ComprarEntrada`.
2. `ServicioCompraEntrada` consulta `ExposicionVendible` y `TipoEntrada`.
3. El dominio crea el `Boleto` y calcula el `PrecioEntrada` aplicando el descuento del tipo de entrada.
4. El servicio solicita el cobro por `PasarelaPago`; el adaptador correspondiente se comunica con la pasarela externa.
5. Si el pago se aprueba y el boleto se guarda, se devuelve `ResultadoCompra` y el comprobante al cliente.
6. Si el pago se rechaza, no se guarda nada y se devuelve el error.
7. Si el cobro fue aprobado pero falla el guardado, se solicita el reembolso por el mismo puerto y se devuelve un error de compensación.

**Correspondencia con el esquema:** el boleto se persiste en `tickets`; `unit_price` toma el precio de la exposición, `final_price` refleja el descuento y `tour_id` queda nulo porque se trata de una entrada sin visita guiada. La regla `0 <= final_price <= unit_price` se valida en el objeto de valor `PrecioEntrada`.

**Límite de alcance:** no se modelan reintentos, timeouts ni idempotencia de la pasarela; son aspectos de diseño detallado que no forman parte de este diagrama de modelado.

**Nota de implementación:** el puerto `PasarelaPago` se conserva como abstracción del diseño; su adaptador concreto será un simulador que aprueba o rechaza el pago sin conectar con un proveedor externo ni utilizar datos de pago reales.

## Diagrama de actividad — Gestionar convenio temporal

![[system-activity-manage-loan-agreement.svg]]

El diagrama refina el caso de uso paraguas **Gestionar convenios temporales** y cubre el ciclo completo: solicitud, respuesta del museo externo, formalización, tránsito, recepción, verificación, asignación a la exposición, devolución y cierre. Los subcasos asociados (solicitar préstamo, registrar respuesta, formalizar, registrar recepción, registrar devolución y cerrar convenio) aparecen como acciones dentro del flujo.

**Carriles y responsabilidades:**

- **Curador:** inicia la solicitud, formaliza el convenio y registra recepción y devolución.
- **Encargado de inventario:** registra obras en tránsito y las reubica o asigna a la exposición.
- **Sistema MuseoArte:** valida reglas, registra estados y fechas, y envía la solicitud.
- **Museo externo:** evalúa la solicitud, responde y envía las obras.

**Decisiones principales:** datos válidos de la solicitud, aprobación o rechazo del convenio y devolución completa de las obras. Si la solicitud es rechazada, el convenio y las obras pasan a `rejected` y el flujo termina. Si faltan condiciones para formalizar, el convenio permanece en `approved`; en el diagrama se indica dentro de la acción de formalización para no introducir estados que el esquema no admite.

**Correspondencia con el esquema:** se utilizan únicamente los estados permitidos de `loan_agreements` (`requested`, `approved`, `rejected`, `formalized`, `closed`) y de `loan_items` (`requested`, `in_transit`, `received`, `verified`, `returned`, `rejected`). También se reflejan las guardas `end_date > start_date`, la unicidad de `(exhibition_id, external_museum_id)` y la regla de que `returned_at` solo puede existir si existe `received_at` y es posterior o igual.

**Supuesto de alcance:** la respuesta del museo externo se modela a nivel de convenio completo (aprobar o rechazar todo). No se representa un rechazo parcial de obras para no inventar un estado parcial de convenio que la base de datos no contempla.

## Diagrama de clases — Módulo Ventas con arquitectura hexagonal modular

![[system-class-diagram.svg]]

El diagrama no reproduce las 17 tablas. Presenta un **mapa de módulos** (`identidad`, `catálogo`, `inventario`, `convenios`, `guías` y `ventas`) y desarrolla únicamente la porción **Ventas**, que es la que implementa el caso de uso del diagrama de secuencia.

**Organización del módulo Ventas:**

- **Dominio:** `Boleto` (raíz de agregado), `TipoEntrada` (entidad) y `PrecioEntrada` (objeto de valor). El dominio concentra las reglas de precio y no depende de PostgreSQL, de la pasarela ni de los adaptadores.
- **Aplicación:** el puerto de entrada `ComprarEntrada` y su implementación `ServicioCompraEntrada`. El servicio orquesta el caso de uso y depende de interfaces, no de adaptadores concretos.
- **Puertos de salida:** `ConsultaExposiciones`, `TiposEntrada`, `Boletos` y `PasarelaPago`.
- **Adaptadores de salida:** los repositorios PostgreSQL para tipos de entrada y boletos, el adaptador de la pasarela de pagos y el adaptador que consume el puerto publicado del módulo `catálogo`.
- **DTO de frontera:** `ComandoCompraEntrada`, `ResultadoCompra`, `ExposicionVendible`, `SolicitudCobro` y `ResultadoPago`. Evitan exponer entidades de otros módulos o detalles de persistencia.

**Reglas arquitectónicas representadas:**

1. El dominio no conoce la aplicación ni la infraestructura.
2. La aplicación depende de puertos; los adaptadores implementan esos puertos (flecha discontinua con triángulo hueco).
3. `ventas` no accede a entidades ni tablas de `catálogo`: `AdaptadorConsultaExposiciones` consume `ConsultarExposicionUseCase`, un puerto publicado por `catálogo`, y traduce su DTO (`ExposicionCatalogo`) al DTO propio `ExposicionVendible`.
4. Las dependencias entre módulos atraviesan únicamente puertos publicados; las entidades y los repositorios internos no se exportan.
5. Los adaptadores de persistencia mapean `Boleto` a `tickets` y `TipoEntrada` a `ticket_types`. `PrecioEntrada` y los DTO son objetos de dominio o aplicación, no tablas.

**Alcance:** los demás módulos aparecen como contexto para demostrar la modularidad, pero no se despliegan sus clases internas. El objetivo es que el diagrama sea legible y que sirva como ejemplo concreto de la arquitectura que se aplicará al resto del sistema.