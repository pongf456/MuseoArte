
Esta sección define el diseño de las interfaces de usuario. Se apoya en los resultados de la fase 2 (entidades y reglas de la base de datos) y de la fase 3 (actores, casos de uso y arquitectura modular) para establecer cómo se verán, organizarán e interactuarán las pantallas del sistema.

El diseño se aplica sobre una librería de componentes genérica y accesible (**shadcn/ui**) siguiendo el enfoque de **diseño atómico**. La identidad visual del sistema se limita a la selección de una paleta de colores y unas tipografías, de modo que todos los componentes compartan una apariencia coherente sin desarrollar una librería propia desde cero.

## Actores y canales

El sistema se divide en dos canales: el **portal público**, disponible en `/`, y el **backoffice administrativo**, disponible en `/admin`.

| Actor | Canal | Responsabilidades principales |
|---|---|---|
| Visitante (cliente) | Portal público (`/`) | Consultar exposiciones, comprar entradas y reservar visitas guiadas |
| Operador | Backoffice (`/admin`) | Vender entradas en taquilla, programar visitas guiadas, registrar guías y horarios, consultar reservas y validar boletos |
| Curador | Backoffice (`/admin`) | Gestionar museos externos, ubicaciones, exposiciones y convenios temporales; asignar obras a exposiciones |
| Encargado de inventario | Backoffice (`/admin`) | Gestionar obras de arte, obras en tránsito y reubicaciones; consultar ubicaciones |
| Guía | Backoffice (`/admin`) | Consultar sus visitas asignadas y bloques de trabajo; seleccionar sus bloques de trabajo a partir de los horarios definidos; gestionar sus idiomas de trabajo |
| Usuarios del sistema | Backoffice (`/admin/login`) | Iniciar sesión y acceder a las funciones permitidas según su rol |

## Enfoque de diseño: Atomic Design

El diseño atómico (Atomic Design) es una metodología que organiza la interfaz en niveles de menor a mayor complejidad, de forma similar a un sistema de elementos químicos. Cada nivel se construye combinando los elementos del nivel anterior.

En MuseoArte se aplicarán los siguientes niveles:

1. **Tokens de diseño:** valores base que definen la apariencia: colores, tipografías, espaciados y radios de borde.
2. **Átomos:** elementos indivisibles de la interfaz, como botones, campos de texto, etiquetas o iconos.
3. **Moléculas:** combinaciones pequeñas de átomos con una función concreta, como un campo de formulario con su etiqueta y mensaje de error.
4. **Organismos:** conjuntos funcionales formados por varias moléculas, como una tabla de datos con búsqueda y paginación, o un formulario completo.
5. **Plantillas:** estructuras de página que organizan los organismos sin contenido concreto, como el layout del portal público o del backoffice.
6. **Páginas:** pantallas concretas con contenido real y rutas definidas, como el catálogo de exposiciones o la lista de obras.

Se eligió este enfoque porque favorece la consistencia entre pantallas, la reutilización de componentes y el mantenimiento del sistema a medida que crece.

| Nivel | Ejemplo en MuseoArte |
|---|---|
| Tokens | Paleta de colores, tipografías, radios y espaciados |
| Átomos | Botón «Guardar», campo de texto, insignia de estado, icono |
| Moléculas | Campo de formulario, barra de búsqueda, selector de fecha, paginación |
| Organismos | Menú lateral del backoffice, tabla de obras, formulario de exposición, calendario de horarios |
| Plantillas | Estructura del portal público, estructura del backoffice, plantilla de listado y de formulario |
| Páginas | `/exposiciones`, `/admin/obras`, `/admin/convenios/[id]`, `/entradas/comprar` |

## Uso de shadcn/ui

shadcn/ui es una colección de componentes reutilizables y accesibles construidos con Tailwind CSS y Radix UI. A diferencia de una librería cerrada, sus componentes se integran al código del proyecto, lo que permite utilizarlos como base y adaptarlos mediante sus variantes y propiedades.

En MuseoArte se utiliza shadcn/ui como **librería genérica de componentes** para todos los niveles atómicos. No se diseña un sistema de componentes propio: se seleccionan los componentes de shadcn/ui, se combinan según el enfoque atómico y se configuran con la paleta y las tipografías del sistema.

Se eligió porque:

- Proporciona componentes accesibles y con comportamiento probado.
- Mantiene una apariencia uniforme en todo el sistema.
- Permite cambiar la identidad visual mediante tokens de color y tipografía.
- Facilita la construcción de formularios, tablas, diálogos y menús requeridos por los casos de uso.

## Identidad visual

La identidad visual de MuseoArte busca transmitir una imagen sobria, cultural y contemporánea. Se compone únicamente de una paleta de colores y dos tipografías aplicadas mediante los tokens de shadcn/ui.

### Paleta de colores

La paleta combina una base neutra cálida con un color primario burdeos profundo y un acento dorado apagado, evocando el ambiente de un museo sin sacrificar la legibilidad.

| Token | Color | Hex | Uso |
|---|---|---|---|
| `background` | Crema cálido | `#FAF9F6` | Fondo general del sistema |
| `foreground` | Negro cálido | `#1C1917` | Texto principal |
| `card` | Blanco | `#FFFFFF` | Tarjetas, diálogos y contenedores |
| `primary` | Burdeos profundo | `#6B2737` | Botones principales, enlaces y foco |
| `primary-foreground` | Crema cálido | `#FAF9F6` | Texto sobre el color primario |
| `secondary` | Arena claro | `#EFE9E1` | Fondos secundarios y etiquetas |
| `secondary-foreground` | Gris oscuro | `#292524` | Texto sobre fondos secundarios |
| `muted` | Gris cálido claro | `#F2F0EC` | Fondos apagados y estados deshabilitados |
| `muted-foreground` | Gris piedra | `#78716C` | Texto secundario y ayudas |
| `accent` | Oro apagado | `#B08D57` | Detalles decorativos e iconos de acento |
| `accent-foreground` | Negro cálido | `#1C1917` | Texto sobre el color de acento |
| `destructive` | Rojo oscuro | `#B91C1C` | Errores y acciones destructivas |
| `border` / `input` | Gris arena | `#E5E0D8` | Bordes y campos de entrada |
| `ring` | Burdeos profundo | `#6B2737` | Anillo de foco |

El color dorado se utiliza únicamente como acento decorativo o en iconos; no se emplea para texto sobre fondos claros porque no alcanzaría un contraste suficiente. Todos los textos principales cumplen como mínimo el nivel AA de contraste según las pautas WCAG.

### Tipografías

| Uso | Tipografía | Características |
|---|---|---|
| Títulos y encabezados | **Cormorant Garamond** | Serif editorial y elegante, adecuada para la temática cultural del museo |
| Cuerpo, formularios, tablas y botones | **Inter** | Sans serif de alta legibilidad en tamaños pequeños y pantallas |
| Respaldo de títulos | Georgia, serif | Alternativa si no se carga la fuente principal |
| Respaldo de texto | `system-ui`, sans-serif | Alternativa del sistema operativo |

Las fuentes se cargan mediante `next/font` para optimizar su descarga. Los títulos utilizan Cormorant Garamond en pesos medios y seminegrita; el texto de interfaz utiliza Inter en pesos regular, medio y seminegrita.

### Tema y lineamientos generales

- El tema inicial es claro; la estructura de tokens permite añadir un tema oscuro en el futuro sin modificar los componentes.
- Los colores, tipografías y radios se definen una sola vez como tokens y se reutilizan en todas las pantallas.
- Los mensajes de la interfaz se escriben en español, con lenguaje claro y consistente.
- Los estados (éxito, error, advertencia, información) se comunican con texto y color, no solo con color.

## Catálogo de componentes por nivel atómico

La siguiente tabla relaciona los niveles del diseño atómico con componentes de shadcn/ui y ejemplos propios de MuseoArte.

| Nivel | Componentes base de shadcn/ui | Ejemplos en MuseoArte |
|---|---|---|
| Tokens | Variables de tema de shadcn/ui | Paleta, tipografías, radios y espaciados |
| Átomos | `Button`, `Input`, `Label`, `Badge`, `Checkbox`, `RadioGroup`, `Select`, `Separator`, `Skeleton`, iconos de `lucide-react` | Botón «Registrar obra», campo de correo, insignia de estado, icono de calendario |
| Moléculas | Campo de formulario (etiqueta + entrada + error), `Breadcrumb`, `Pagination`, selector de fecha, barra de búsqueda | Campo «Año de creación», buscador de obras, paginación de exposiciones, insignia de estado del convenio |
| Organismos | Menú lateral y encabezado, `DataTable` con barra de herramientas, formulario completo, `Dialog`, `AlertDialog`, calendario de horarios | Listado de obras con filtros, formulario de exposición, confirmación de eliminación, agenda de visitas guiadas |
| Plantillas | Estructura de página con encabezado, contenido y acciones | Plantilla del portal público, plantilla del backoffice, plantilla de listado, plantilla de formulario, plantilla de asistente |
| Páginas | Combinación de plantillas con datos y rutas concretas | Catálogo de exposiciones, venta en taquilla, detalle de convenio, gestión de idiomas del guía |

## Mapa de navegación

### Portal público (`/`)

El portal público está orientado al visitante y no requiere inicio de sesión.

- `/` — página de inicio con información del museo y exposiciones destacadas.
- `/exposiciones` — catálogo de exposiciones permanentes y temporales.
- `/exposiciones/[id]` — detalle de una exposición con obras, fechas y precio base.
- `/entradas/comprar` — compra de entrada mediante un asistente paso a paso.
- `/visitas-guiadas/reservar` — reserva de visita guiada mediante un asistente paso a paso.
- `/reservas/consultar` — consulta de una reserva o boleto existente.

### Backoffice administrativo (`/admin`)

El backoffice requiere inicio de sesión y muestra en el menú lateral únicamente las secciones permitidas para el rol del usuario.

- `/admin/login` — inicio de sesión (todos los roles).
- `/admin` — panel inicial con accesos según el rol.
- `/admin/taquilla` — venta de entradas y reserva de visita guiada en taquilla (operador).
- `/admin/validar` — validación de boletos por QR o por ID + nombres + apellidos (operador).
- `/admin/reservas` — consulta de reservas (operador).
- `/admin/guias` — registro y consulta de guías y asignación de idiomas (operador).
- `/admin/horarios` — registro y consulta de horarios (operador).
- `/admin/visitas-guiadas` — programación de visitas guiadas y notificación al guía (operador).
- `/admin/museos-externos` — gestión de museos externos (curador).
- `/admin/ubicaciones` — gestión de salas y bóvedas (curador; consulta para encargado de inventario).
- `/admin/exposiciones` — gestión de exposiciones y asignación de obras (curador).
- `/admin/convenios` — gestión de convenios temporales, desde la solicitud hasta el cierre (curador).
- `/admin/obras` — consulta de obras de arte (curador y encargado de inventario) y gestión/reubicación de obras en tránsito (encargado de inventario).
- `/admin/mis-visitas` — visitas asignadas al guía (guía).
- `/admin/mis-idiomas` — idiomas de trabajo del guía (guía).
- `/admin/mi-horario` — bloques de trabajo del guía: consulta de horarios disponibles y bloques seleccionados, y selección de bloques (guía).

### Navegación por rol

| Rol | Secciones visibles en el menú |
|---|---|
| Operador | Panel, Taquilla, Validar, Reservas, Guías, Horarios, Visitas guiadas |
| Curador | Panel, Museos externos, Ubicaciones, Exposiciones, Convenios, Obras (consulta) |
| Encargado de inventario | Panel, Obras, Ubicaciones (consulta) |
| Guía | Panel, Mis visitas, Mis idiomas, Mi horario |

## Inventario de pantallas

### Portal público

| Código | Pantalla | Actor | Casos de uso | Entidades | Operaciones |
|---|---|---|---|---|---|
| UI-P01 | Inicio | Visitante | Consultar información del museo | `exhibitions` | Consulta |
| UI-P02 | Catálogo de exposiciones | Visitante | Consultar exposiciones | `exhibitions`, `exhibitions_artworks`, `artworks` | Consulta y filtrado |
| UI-P03 | Detalle de exposición | Visitante | Consultar exposición | `exhibitions`, `artworks`, `locations` | Consulta |
| UI-P04 | Comprar entrada | Visitante | Comprar entrada; seleccionar tipo de entrada; registrar datos del visitante; validar pago (simulado); validar ticket; generar serial firmado y código QR | `exhibitions`, `ticket_types`, `tickets` | Registro, consulta y emisión de QR |
| UI-P05 | Reservar visita guiada | Visitante | Reservar visita guiada; seleccionar tipo de entrada; registrar datos del visitante; validar pago (simulado); validar ticket; generar serial firmado y código QR | `tickets`, `ticket_types`, `tours`, `schedules`, `guides`, `languages` | Registro, consulta y emisión de QR |
| UI-P06 | Confirmación de compra o reserva | Visitante | Validar ticket; consultar reserva; mostrar serial firmado y código QR | `tickets`, `exhibitions`, `ticket_types`, `tours` | Consulta |
| UI-P07 | Consultar reserva | Visitante | Consultar reserva; consultar serial firmado y código QR | `tickets`, `tours`, `schedules` | Consulta |

### Backoffice

| Código | Pantalla | Actor | Casos de uso | Entidades | Operaciones |
|---|---|---|---|---|---|
| UI-A01 | Inicio de sesión | Todos los roles | Iniciar sesión | `users`, `roles`, `users_roles` | Autenticación |
| UI-A02 | Panel inicial | Todos los roles | — | Según el rol | Accesos directos |
| UI-A03 | Venta en taquilla | Operador | Vender entrada en taquilla; seleccionar tipo de entrada; registrar datos del visitante; validar pago (simulado); validar ticket; generar serial firmado y código QR | `exhibitions`, `ticket_types`, `tickets` | Registro, consulta e impresión de QR |
| UI-A04 | Consulta de reservas | Operador | Consultar reserva | `tickets`, `tours`, `schedules`, `exhibitions` | Consulta |
| UI-A05 | Gestión de guías | Operador | Registrar guía; consultar guías; asignar idiomas al guía | `guides`, `users`, `languages`, `guides_languages` | Registro, consulta y actualización |
| UI-A06 | Gestión de horarios | Operador | Registrar horario; consultar horarios | `schedules` | Registro y consulta |
| UI-A07 | Programación de visitas guiadas | Operador | Programar visita guiada; notificar al guía | `tours`, `guides`, `schedules` | Registro, consulta y actualización |
| UI-A08 | Validación de boleto | Operador | Validar ticket por código QR (serial firmado) o por ID + nombres + apellidos | `tickets`, `exhibitions`, `ticket_types`, `tours` | Consulta, validación y escaneo de QR |
| UI-A09 | Gestión de museos externos | Curador | Gestionar museos externos | `external_museums` | Registro, consulta, actualización y eliminación |
| UI-A10 | Gestión de ubicaciones | Curador / Encargado de inventario | Gestionar ubicaciones; consultar ubicaciones | `locations` | Registro, consulta, actualización y eliminación (curador); consulta (inventario) |
| UI-A11 | Gestión de exposiciones | Curador | Gestionar exposiciones; asignar obras a exposición; consultar obras | `exhibitions`, `artworks`, `exhibitions_artworks` | Registro, consulta, actualización y cancelación |
| UI-A12 | Gestión de convenios temporales | Curador | Solicitar préstamo de obras; registrar respuesta; formalizar convenio; registrar recepción; registrar devolución; cerrar convenio temporal; consultar obras | `loan_agreements`, `loan_items`, `external_museums`, `exhibitions`, `artworks` | Registro, consulta y actualización de estados |
| UI-A13 | Detalle de convenio temporal | Curador | Formalizar convenio; registrar recepción; registrar devolución; cerrar convenio temporal | `loan_agreements`, `loan_items`, `artworks` | Consulta y actualización de estados |
| UI-A14 | Gestión de obras | Encargado de inventario / Curador (consulta) | Registrar obras en tránsito; consultar obras; actualizar obra; eliminar obra; consultar ubicaciones | `artworks`, `locations`, `external_museums`, `loan_items` | Registro, consulta, actualización, eliminación y registro de tránsito |
| UI-A15 | Reubicación de obras | Encargado de inventario | Reubicar obras en tránsito; consultar ubicaciones | `artworks`, `locations`, `loan_items` | Actualización |
| UI-A16 | Mis visitas asignadas | Guía | Consultar visitas asignadas | `tours`, `schedules`, `guides` | Consulta |
| UI-A17 | Mis idiomas de trabajo | Guía | Consultar idiomas de trabajo; añadir idioma de trabajo; eliminar idioma de trabajo | `languages`, `guides_languages` | Consulta, registro y eliminación |
| UI-A18 | Mis bloques de trabajo | Guía | Consultar bloques de trabajo; seleccionar bloques de trabajo | `tours`, `schedules`, `guides` | Consulta y registro |
| UI-A19 | Reserva de visita guiada en taquilla | Operador | Registrar reserva de visita guiada; seleccionar tipo de entrada; registrar datos del visitante; validar pago (simulado); validar ticket; verificar disponibilidad de visita guiada; notificar al guía; consultar reserva; generar serial firmado y código QR | `tickets`, `ticket_types`, `tours`, `schedules`, `guides`, `languages` | Registro, consulta e impresión de QR |

## Patrones de interacción

### Listados

Las pantallas de consulta siguen una estructura común:

- Título de la sección y botón principal «Nuevo» (cuando el rol lo permite).
- Barra de búsqueda y filtros relevantes (por tipo, estado, fechas o ubicación).
- Tabla con columnas descriptivas y acciones por fila («Ver», «Editar», «Eliminar» o «Cancelar»).
- Paginación cuando el volumen de registros lo requiera.
- Estado vacío con un mensaje claro y una acción sugerida cuando no hay resultados.
- Indicadores de carga y mensajes de error comprensibles.

### Formularios

Los formularios de registro y edición presentan:

- Campos con etiqueta, ayuda contextual y marca de obligatorio cuando corresponda.
- Validación en el momento de enviar, con mensajes de error junto al campo afectado.
- Botón primario para guardar y botón secundario para cancelar.
- Confirmación mediante notificación al guardar correctamente.
- Protección contra envíos duplicados mientras se procesa la operación.

### Detalle y actualización

Las pantallas de detalle muestran la información principal en una tarjeta de resumen y, debajo, la información relacionada (obras de una exposición, ítems de un convenio, horarios de un guía). Las acciones disponibles dependen del estado del registro y del rol del usuario.

### Eliminación y cancelación

Las acciones destructivas solicitan confirmación mediante un diálogo que explica la consecuencia. Si el registro está siendo utilizado por otros datos del sistema, se muestra el motivo del bloqueo en lugar de un error genérico.

### Asistentes paso a paso

La compra de entradas y la reserva de visitas guiadas se realizan mediante asistentes con pasos visibles, un resumen lateral de la selección y la posibilidad de volver al paso anterior:

1. Selección de exposición, fecha, tipo de entrada y cantidad (o de visita guiada, idioma y horario).
2. Registro de los datos del visitante.
3. Pago simulado y validación.
4. Confirmación con el comprobante en pantalla, que incluye el serial firmado y el código QR del boleto (descargable o imprimible).

El pago es un simulacro: no se solicitan datos bancarios reales ni se conecta con una pasarela externa. El paso de pago permite obtener un resultado aprobado o rechazado para demostrar ambos flujos. El rechazo del pago simulado o los errores de validación se muestran en el paso correspondiente sin perder los datos ingresados.

### Estados y notificaciones

- Los estados de convenios y obras en préstamo se muestran con insignias de color y texto (por ejemplo, «Solicitado», «Aprobado», «Rechazado», «Formalizado», «Cerrado»).
- Los estados de los ítems de préstamo se muestran de forma equivalente («Solicitado», «En tránsito», «Recibido», «Verificado», «Devuelto», «Rechazado»).
- Las operaciones exitosas y los errores se informan mediante notificaciones breves de `sonner`.

### Validación de boletos

La pantalla de validación (UI-A08) permite verificar un boleto de dos formas:

- **Escaneo de QR:** el operador escanea el código del boleto; el sistema lee el serial firmado y verifica la firma y los metadatos del ticket.
- **Ingreso manual:** el operador ingresa el ID del ticket, los nombres y los apellidos del visitante; el sistema valida que coincidan.

En ambos casos se muestra un resultado claro de boleto válido o inválido, sin exponer datos sensibles cuando la validación falla.

## Reglas de negocio reflejadas en la interfaz

Las restricciones del esquema de la fase 2 se trasladan a la interfaz mediante campos obligatorios, listas de selección, validaciones y acciones condicionadas por estado.

| Entidad           | Regla                                                                             | Reflejo en la interfaz                                                                      |
| ----------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `artworks`        | Tipo de obra: pintura, escultura o fotografía                                     | Lista de selección                                                                          |
| `artworks`        | Año de creación entre 1 y 9999                                                    | Campo numérico con validación de rango                                                      |
| `artworks`        | Valor asegurado mayor o igual a cero                                              | Campo numérico con validación                                                               |
| `artworks`        | Obra propia no tiene museo externo; obra prestada debe tener uno                  | Campos condicionados por la opción «Obra propia»                                            |
| `artworks`        | Ubicación obligatoria (sala o bóveda)                                             | Lista de selección de ubicaciones existentes                                                |
| `exhibitions`     | Permanente: sin fechas. Temporal: fechas obligatorias y fin posterior al inicio   | Campos de fecha condicionados por el tipo de exposición y validación de orden               |
| `exhibitions`     | Precio de entrada mayor o igual a cero                                            | Campo numérico con validación                                                               |
| `ticket_types`    | Descuento entre 0 % y 100 %                                                       | Campo numérico con validación                                                               |
| `tickets`         | Precio final mayor o igual a cero y menor o igual al unitario                     | Cálculo automático del precio con descuento y validación                                    |
| `tickets`         | Nombres y apellidos del visitante obligatorios                                    | Campos obligatorios en el paso de datos del visitante                                       |
| `schedules`       | Día entre 1 y 7; hora de fin posterior a la de inicio                             | Selección de día y validación de horas                                                      |
| `tours`           | Cupo máximo mayor que cero; un guía no repite horario                             | Campo numérico y validación de duplicidad                                                   |
| `loan_agreements` | Fecha de fin posterior a la de inicio; un convenio por exposición y museo externo | Validación de fechas y comprobación de duplicidad                                           |
| `loan_agreements` | Estados solicitado, aprobado, rechazado, formalizado y cerrado                    | Acciones disponibles según el estado y fecha de firma al formalizar                         |
| `loan_items`      | Estados solicitado, en tránsito, recibido, verificado, devuelto y rechazado       | Acciones disponibles según el estado                                                        |
| `loan_items`      | Fecha de devolución solo si existe recepción y es posterior o igual               | Campos de fecha condicionados y validados                                                   |
| `guides`          | Un usuario del sistema por guía                                                   | Selección de usuario activo sin guía asociado                                               |
| `users`           | Correo único y cuenta activa                                                      | Validación de unicidad y bloqueo de cuentas inactivas                                       |
| `tickets`         | Serial firmado derivado de los metadatos del boleto; el QR contiene el serial     | El comprobante muestra serial y QR; la validación acepta QR o ID + nombres + apellidos      |
| `tours`           | Un guía no repite horario; cupo máximo mayor que cero                             | En Mi horario, el guía selecciona bloques de `schedules` existentes e indica el cupo máximo |

### Flujo de estados del convenio temporal

El detalle del convenio presenta las acciones permitidas según su estado:

- **Solicitado:** registrar respuesta del museo externo (aprobar o rechazar).
- **Aprobado:** formalizar el convenio, registrando la fecha de firma.
- **Rechazado:** convenio cerrado sin acciones posteriores.
- **Formalizado:** registrar recepción de obras, verificación y devolución de los ítems; cerrar el convenio cuando todas las obras hayan sido devueltas.
- **Cerrado:** solo consulta.

## Accesibilidad y usabilidad

- Todos los campos de formulario tienen una etiqueta asociada y los errores se describen con texto claro.
- Los componentes de shadcn/ui proporcionan navegación por teclado y foco visible; el anillo de foco utiliza el color primario.
- Los colores cumplen el nivel de contraste AA; la información de estado no depende únicamente del color.
- El diseño es adaptable a móvil, tableta y escritorio; las tablas permiten desplazamiento horizontal en pantallas pequeñas.
- Los mensajes utilizan lenguaje sencillo y coherente en todo el sistema.
- Las acciones destructivas están claramente diferenciadas y requieren confirmación.

## Trazabilidad con los casos de uso

| Actor | Caso de uso | Pantallas relacionadas |
|---|---|---|
| Visitante | Comprar entrada | UI-P02, UI-P03, UI-P04, UI-P06 |
| Visitante | Reservar visita guiada | UI-P02, UI-P05, UI-P06 |
| Visitante | Consultar reserva | UI-P07 |
| Operador | Vender entrada en taquilla | UI-A03 |
| Operador | Programar visita guiada | UI-A07 |
| Operador | Registrar guía | UI-A05 |
| Operador | Registrar horario | UI-A06 |
| Operador | Asignar idiomas al guía | UI-A05 |
| Operador | Consultar reserva | UI-A04 |
| Operador | Validar ticket (por QR o por ID + nombres + apellidos) | UI-A08 |
| Operador | Registrar reserva de visita guiada | UI-A19 |
| Operador | Consultar guías y horarios | UI-A05, UI-A06 |
| Operador | Notificar al guía | UI-A07 |
| Curador | Gestionar museos externos | UI-A09 |
| Curador | Gestionar ubicaciones | UI-A10 |
| Curador | Gestionar exposiciones | UI-A11 |
| Curador | Solicitar préstamo de obras | UI-A12 |
| Curador | Cerrar convenio temporal | UI-A12, UI-A13 |
| Curador | Asignar obras a exposición | UI-A11 |
| Curador | Consultar obras | UI-A11, UI-A12 |
| Encargado de inventario | Registrar obras en tránsito | UI-A14 |
| Encargado de inventario | Consultar obras | UI-A14 |
| Encargado de inventario | Actualizar obra | UI-A14 |
| Encargado de inventario | Eliminar obra | UI-A14 |
| Encargado de inventario | Reubicar obras en tránsito | UI-A15 |
| Encargado de inventario | Consultar ubicaciones | UI-A10, UI-A14, UI-A15 |
| Guía | Consultar visitas asignadas | UI-A16 |
| Guía | Consultar idiomas de trabajo | UI-A17 |
| Guía | Añadir idioma de trabajo | UI-A17 |
| Guía | Eliminar idioma de trabajo | UI-A17 |
| Guía | Consultar bloques de trabajo | UI-A18 |
| Guía | Seleccionar bloques de trabajo | UI-A18 |

## Pendientes de prototipado

Como complemento al diseño especificado en este documento, se elaborarán wireframes o bocetos de las pantallas críticas para adjuntarlos como evidencia:

- Compra de entrada y reserva de visita guiada (asistentes paso a paso).
- Venta en taquilla.
- Listado y formulario de obras de arte.
- Detalle de convenio temporal con sus estados.
- Agenda de visitas del guía.

## Conclusiones

El diseño de interfaces de MuseoArte se apoya en shadcn/ui como librería genérica de componentes y en el diseño atómico como método de organización. La identidad visual se reduce a una paleta de colores y dos tipografías, lo que garantiza consistencia y accesibilidad sin desarrollar componentes propios. El inventario de pantallas y la matriz de trazabilidad aseguran que los casos de uso y las entidades de las fases anteriores estén cubiertos por la interfaz.

## Glosario

- **Diseño atómico:** metodología que organiza la interfaz en átomos, moléculas, organismos, plantillas y páginas.
- **Token de diseño:** valor base reutilizable que define colores, tipografías o espaciados.
- **Componente:** elemento reutilizable de la interfaz con apariencia y comportamiento definidos.
- **Wireframe:** boceto de baja fidelidad que representa la estructura de una pantalla.
- **CRUD:** conjunto de operaciones de creación, consulta, actualización y eliminación.
- **Estado vacío:** mensaje que se muestra cuando una consulta no devuelve resultados.
