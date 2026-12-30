# Stack tecnológico

La siguiente sección describe y justifica las tecnologías seleccionadas para el desarrollo del sistema **MuseoArte**  (la fase 5). Su propósito es dejar constancia de las decisiones técnicas tomadas en el diseño del sistema y servir como referencia para las fases posteriores del proyecto.

El stack se eligió teniendo en cuenta el modelo de datos de la fase 2, la arquitectura modular de la fase 3 y las necesidades de interfaz de la fase 4. Las versiones concretas de cada herramienta no se documentan aquí; se fijan al inicio de la implementación mediante el gestor de paquetes.

## Criterios de selección

Las tecnologías se evaluaron con los siguientes criterios:

- **Integración:** que las herramientas se complementen sin duplicar responsabilidades.
- **Aprendizaje y documentación:** que exista suficiente documentación y comunidad para un proyecto individual apoyado por agentes de IA.
- **Alineación con el diseño del sistema:** que permitan reflejar los módulos, roles y reglas definidos en las fases anteriores.
- **Productividad:** que reduzcan trabajo repetitivo y permitan concentrar el esfuerzo en la lógica del negocio.
- **Despliegue:** que el sistema pueda ejecutarse y publicarse de forma sencilla para la sustentación.
- **Seguridad:** que ofrezcan mecanismos adecuados para autenticación, contraseñas y control de acceso.

## Resumen del stack

| Capa                     | Tecnología                            | Propósito en MuseoArte                                                 |
| ------------------------ | ------------------------------------- | ---------------------------------------------------------------------- |
| Lenguaje                 | TypeScript                            | Tipado de entidades, reglas de negocio y contratos entre módulos       |
| Aplicación fullstack     | Next.js                               | Interfaz, rutas y lógica de servidor en un solo proyecto               |
| Gestión de paquetes      | pnpm                                  | Instalación de dependencias y ejecución de tareas del proyecto         |
| Estilos e interfaz       | Tailwind CSS y shadcn/ui              | Sistema visual consistente y componentes accesibles                    |
| Base de datos            | PostgreSQL                            | Persistencia de la información según el esquema de la fase 2           |
| Acceso a datos           | Drizzle ORM                           | Consultas tipadas y control de cambios del esquema                     |
| Autenticación            | JWT con `jose` y `argon2`             | Sesiones seguras, protección de contraseñas y control por roles        |
| Formularios y validación | React Hook Form y Zod                 | Captura de datos y validación reutilizable                             |
| Utilidades               | `date-fns`, `lucide-react` y `sonner` | Manejo de fechas, iconografía y notificaciones                         |
| Códigos QR               | `qrcode` y `@zxing/browser`           | Generación del QR del boleto y lectura en la validación del backoffice |
| Pruebas                  | Vite y Vitest                         | Pruebas automatizadas de reglas y componentes                          |
| Producción               | Docker Compose y Cloudflare Tunnel    | Ejecución reproducible y publicación segura del sistema                |

## Descripción y justificación por tecnología

### Next.js como aplicación fullstack

Next.js es un framework basado en React que permite construir la interfaz y la lógica de servidor dentro de un mismo proyecto. En MuseoArte se utiliza para el **portal público** (rutas bajo `/`) y para el **backoffice administrativo** (rutas bajo `/admin`).

Se eligió porque unifica frontend y backend en una sola base de código, ofrece enrutamiento y renderizado en servidor —útil para el catálogo público de exposiciones— y facilita la organización del sistema en módulos. Además, permite implementar las pantallas de la fase 4 sin necesidad de mantener dos proyectos separados.

### TypeScript

TypeScript es un lenguaje que añade tipos al JavaScript. En el proyecto se utiliza para representar las entidades del dominio (obras, exposiciones, convenios, boletos), los contratos entre módulos y los datos que viajan entre la interfaz y el servidor.

Se eligió porque reduce errores al detectar inconsistencias antes de ejecutar el sistema y mejora la comprensión del código, especialmente en un proyecto con varios módulos y reglas de negocio.

### pnpm

pnpm es un gestor de paquetes para proyectos JavaScript y TypeScript. Se utiliza para instalar dependencias y ejecutar los comandos de desarrollo, pruebas y construcción del sistema.

Se eligió por su velocidad, su uso eficiente del espacio en disco y porque garantiza instalaciones reproducibles mediante un archivo de bloqueo de dependencias.

### Tailwind CSS y shadcn/ui

Tailwind CSS es un framework de estilos basado en clases utilitarias que permite construir interfaces de forma rápida y consistente. shadcn/ui es una colección de componentes reutilizables y accesibles construidos sobre Tailwind CSS y Radix UI, que se integran directamente en el código del proyecto.

En MuseoArte se utilizan para todas las pantallas del portal público y del backoffice. El detalle del enfoque visual se encuentra en [[Diseño de las interfaces de usuario]].

Se eligieron porque ofrecen componentes accesibles y consistentes sin imponer una identidad visual cerrada; la personalización se limita a la paleta de colores y las tipografías definidas en el diseño de interfaces.

### PostgreSQL

PostgreSQL es un sistema de gestión de bases de datos relacional y de código abierto. Se utiliza como almacén principal del sistema y contiene las tablas definidas en el esquema de la fase 2 (`database/schema.sql`), incluidas las tablas de autenticación y roles incorporadas en la fase 3.

Se eligió porque respalda las relaciones, restricciones de integridad y validaciones del esquema (claves foráneas, unicidad, rangos y estados permitidos), lo que ayuda a mantener la consistencia de la información del museo.

### Drizzle ORM

Drizzle ORM es una herramienta que permite definir el esquema de la base de datos en TypeScript y realizar consultas tipadas, así como gestionar los cambios del esquema mediante migraciones.

Se utiliza para conectar la lógica del sistema con PostgreSQL, manteniendo una correspondencia clara con el esquema relacional de la fase 2. Se eligió porque permite conservar consultas SQL explícitas y comprensibles, y porque su tipado se integra naturalmente con TypeScript.

### Autenticación: JWT con `jose` y `argon2`

La autenticación se basa en **JSON Web Tokens (JWT)**, un estándar para transmitir de forma firmada la identidad del usuario y sus roles. La librería `jose` se encarga de firmar y verificar esos tokens. Las contraseñas se almacenan como **hash** utilizando `argon2`, un algoritmo diseñado para proteger contraseñas incluso ante ataques de fuerza bruta.

En MuseoArte el usuario inicia sesión en `/admin/login`, el sistema verifica su contraseña y su estado activo, y emite un token con su identidad y sus roles. El token se guarda en una cookie segura y se comprueba en el servidor antes de permitir el acceso a las rutas administrativas.

Se eligió esta combinación porque permite controlar el acceso por roles (`operador`, `curador`, `encargado de inventario` y `guía`) definidos en las tablas `roles`, `users` y `users_roles`, sin almacenar contraseñas en texto plano ni depender de sesiones en memoria del servidor.

### React Hook Form y Zod

React Hook Form es una librería para gestionar formularios en React de manera eficiente. Zod es una librería para definir esquemas de validación de datos en TypeScript.

Se utilizan de forma conjunta en todos los formularios del sistema: registro de obras, exposiciones, convenios temporales, guías, horarios, venta de entradas y reservas de visitas guiadas. Zod permite expresar reglas como rangos de años, precios no negativos, fechas coherentes o campos obligatorios según el estado del registro; React Hook Form se encarga de mostrar los errores y controlar el estado del formulario.

Se eligieron porque permiten reutilizar las mismas reglas de validación en el cliente y en el servidor, mejorando la experiencia de uso y evitando inconsistencias con las restricciones de la base de datos.

### Utilidades: `date-fns`, `lucide-react` y `sonner`

- **`date-fns`:** manejo y formateo de fechas en horarios, visitas guiadas, exposiciones temporales y convenios de préstamo.
- **`lucide-react`:** iconografía vectorial consistente para menús, botones y estados de la interfaz.
- **`sonner`:** notificaciones breves (toasts) para confirmar operaciones exitosas o informar errores.

Se eligieron por ser librerías ligeras, compatibles con el stack y orientadas a mejorar la claridad y el feedback de la interfaz.

### Códigos QR y serial firmado del boleto

El serial de cada boleto se calcula a partir de sus metadatos (`id`, nombres, apellidos, exposición, tipo de entrada, fecha de visita, tour si aplica y fecha de compra) y se firma con HMAC-SHA256 usando un secreto de aplicación (`TICKET_SIGNING_SECRET`). El código QR codifica exactamente el serial firmado; no incluye los metadatos en texto legible.

- La generación del QR en servidor o cliente se realiza con `qrcode`.
- La lectura del QR en el backoffice se realiza en el navegador con `@zxing/browser`.
- La verificación de la firma se ejecuta en el servidor: se recupera el boleto por su identificador, se recalcula la firma y se compara en tiempo constante.
- El serial es determinístico y regenerable desde la fila de `tickets`, por lo que no requiere cambios en el esquema.
- La rotación del secreto invalida los QR emitidos previamente y debe coordinarse con la reemisión de boletos.

### Pruebas: Vite y Vitest

Vitest es un marco de pruebas unitarias y de integración para proyectos TypeScript y React. Se apoya en Vite para transformar y ejecutar el código durante las pruebas; Vite no se utiliza como empaquetador de la aplicación, ya que esa función la cumple Next.js.

Las pruebas se centran en las reglas de negocio (por ejemplo, cálculo del precio final de una entrada o transiciones de estado de un convenio) y en componentes clave de la interfaz. Se eligió porque es rápido, se integra bien con TypeScript y Zod, y permite aplicar el enfoque de TDD previsto para la fase 5. No se utilizará Playwright; los flujos completos se validarán manualmente durante la sustentación.

### Docker Compose

Docker Compose es una herramienta que permite definir y ejecutar varios contenedores como un solo entorno. En MuseoArte se utiliza para ejecutar la aplicación, la base de datos PostgreSQL y el túnel de Cloudflare de forma conjunta.

Se eligió porque garantiza que el sistema funcione igual en desarrollo y en producción, simplifica la puesta en marcha para la evaluación y permite describir la infraestructura en un único archivo de configuración.

### Cloudflare Tunnel

Cloudflare Tunnel es un servicio que permite publicar una aplicación alojada localmente o en un servidor sin abrir puertos directamente a internet. El tráfico se dirige de forma segura a través de Cloudflare, que además proporciona HTTPS y un dominio.

Se utiliza en producción para que el profesor pueda acceder al sistema publicado desde un navegador. Se eligió porque evita configurar reglas de firewall o certificados manualmente y reduce la exposición directa del servidor.

## Relación con la arquitectura del sistema

El stack permite llevar a la práctica la arquitectura modular definida en el diagrama de clases de la fase 3, basada en la separación entre dominio, aplicación e infraestructura:

| Elemento de la arquitectura | Implementación con el stack                                                           |
| --------------------------- | ------------------------------------------------------------------------------------- |
| Dominio (reglas de negocio) | Clases y objetos de TypeScript sin dependencias de la interfaz ni de la base de datos |
| Aplicación (casos de uso)   | Servicios que orquestan las operaciones del sistema                                   |
| Puertos de entrada          | Rutas, componentes de servidor y acciones de Next.js                                  |
| Puertos de salida           | Interfaces implementadas por adaptadores                                              |
| Adaptadores de persistencia | Repositorios con Drizzle ORM sobre PostgreSQL                                         |
| Adaptador de pagos          | Simulador que implementa el puerto de pagos de la fase 3 sin conectar con un proveedor externo |
| Módulos del sistema         | `identidad`, `catálogo`, `inventario`, `convenios`, `guías` y `ventas`                |

Esta organización permite que las reglas del negocio no dependan de la interfaz ni de la base de datos, y que los módulos se comuniquen mediante contratos definidos.

## Seguridad y gestión de roles

- El acceso administrativo está protegido mediante inicio de sesión en `/admin/login`.
- Las contraseñas se almacenan como hash con `argon2`; nunca se guardan ni se muestran en texto plano.
- Al iniciar sesión se emite un JWT firmado con `jose` que contiene la identidad del usuario y sus roles.
- El token se almacena en una cookie segura (`httpOnly`, `Secure` y `SameSite`) y se valida en el servidor en cada petición protegida.
- Los roles del usuario se obtienen de las tablas `users_roles` y `roles`.
- Cada pantalla administrativa y cada acción se autoriza según el rol: operador, curador, encargado de inventario o guía.
- El portal público no requiere autenticación para consultar exposiciones, comprar entradas o reservar visitas guiadas.

## Entorno de desarrollo y producción

| Entorno | Configuración | Uso |
|---|---|---|
| Desarrollo | Aplicación ejecutada con pnpm y PostgreSQL local o en contenedor | Programación, pruebas y depuración |
| Producción | Docker Compose con contenedores para la aplicación, PostgreSQL y Cloudflare Tunnel | Publicación del sistema para la evaluación |

En ambos entornos las credenciales y secretos se manejan mediante variables de entorno y no se incluyen en el repositorio. En producción, los datos de PostgreSQL se conservan en un volumen persistente y se aplican los procedimientos de respaldo descritos en [[Mantenimiento y respaldo]].

## Decisiones de alcance y riesgos

- **Pago simulado:** las compras y reservas no procesan cobros reales. El puerto de pagos definido en la fase 3 se mantiene como abstracción, pero su adaptador concreto será un simulador que aprueba o rechaza el pago; no se solicitan datos bancarios reales, no se usan credenciales de pasarela ni se conecta con un proveedor externo.
- **Serial firmado y QR:** el serial se firma con un secreto de entorno y el QR solo contiene ese serial. La rotación del secreto invalida boletos ya emitidos; los boletos no deben editarse después de su emisión. La validación de boletos verifica autenticidad y coincidencia de datos; marcar un boleto como usado requeriría un cambio de esquema.
- **Revocación de sesiones:** el cierre de sesión elimina la cookie del cliente; no se contempla inicialmente una lista de revocación de tokens en el servidor.
- **Alcance de los respaldos:** se aplicará lo definido en el plan de mantenimiento y respaldo de la fase 2.
- **Instancia única:** la configuración de producción prevé una sola instancia de la aplicación; no se plantea escalamiento horizontal.
- **Dependencia de Cloudflare:** la publicación mediante túnel requiere una cuenta de Cloudflare y un dominio configurado.
- **Datos iniciales:** la carga de datos de ejemplo (seeding) se realizará en el Sprint 0 de la fase 5, según lo indicado en el roadmap.

## Glosario

- **JWT (JSON Web Token):** token firmado que contiene información sobre la identidad y los roles del usuario.
- **Hash:** transformación irreversible de una contraseña que permite verificarla sin almacenarla en texto plano.
- **ORM:** herramienta que relaciona los objetos del lenguaje de programación con las tablas de una base de datos.
- **Migración:** cambio controlado y versionado en la estructura de la base de datos.
- **RBAC:** control de acceso basado en roles.
- **Contenedor:** paquete aislado que incluye una aplicación y sus dependencias para ejecutarse de forma reproducible.
- **Docker Compose:** herramienta para definir y ejecutar varios contenedores como un conjunto.
- **Túnel:** conexión segura entre un servidor y un servicio externo que permite publicar la aplicación sin abrir puertos.
- **Frontend / Backend:** partes de la aplicación que se ejecutan en el navegador y en el servidor, respectivamente.
- **TDD:** desarrollo guiado por pruebas.
