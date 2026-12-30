---
tipo: historia-de-usuario
id: US-005
epica: "E01 — Habilitadores técnicos"
rol: Usuario del sistema
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "El backoffice necesita una estructura común de navegación para que cada rol acceda a sus secciones."
estimacion: 3
dependencias: [US-004]
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-005 — Construir layout y panel inicial del backoffice

**Historia:** Como **Usuario del sistema**, quiero **un layout común del backoffice con menú lateral y un panel inicial con accesos por rol** para **navegar a las secciones permitidas de forma clara y consistente**.

## Precondiciones

- US-004 completada.
- Mapa de navegación por rol definido en `Diseño de las interfaces de usuario.md`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; rutas y componentes de layout (`/admin/*`), configuración de navegación por rol.
- **Estados o campos clave:** rol del usuario en sesión; secciones visibles según rol.
- **Reglas/invariantes:** el menú solo muestra secciones permitidas al rol; rutas inexistentes muestran página no encontrada; layout adaptable a móvil, tableta y escritorio.

## Flujo principal

1. Crear la plantilla del backoffice con encabezado, menú lateral y área de contenido.
2. Definir el mapa de secciones por rol (Operador, Curador, Encargado de inventario y Guía).
3. Crear la página `/admin` con tarjetas o accesos directos propios de cada rol.
4. Renderizar el menú lateral filtrando por los roles de la sesión.
5. Añadir estados de carga y manejo de rutas no encontradas.

## Flujos alternos / errores

- Si la sesión no tiene roles reconocidos, mostrar solo el panel básico y un aviso.
- Si la pantalla es pequeña, el menú debe poder abrirse/cerrarse sin ocultar el contenido.

## Criterios de aceptación

- [x] Dado un usuario con rol Operador, cuando entra al backoffice, entonces ve las secciones Panel, Taquilla, Reservas, Guías, Horarios y Visitas guiadas.
- [x] Dado un usuario con rol Curador, cuando entra al backoffice, entonces ve Panel, Museos externos, Ubicaciones, Exposiciones y Convenios.
- [x] Dado un usuario con rol Encargado de inventario, cuando entra al backoffice, entonces ve Panel, Obras y Ubicaciones (consulta).
- [x] Dado un usuario con rol Guía, cuando entra al backoffice, entonces ve Panel, Mis visitas, Mis idiomas y Mi horario.
- [x] Dado el backoffice en móvil, cuando se navega por el menú, entonces la navegación sigue siendo usable.

## Notas / riesgos / decisiones pendientes

- La integración real con la sesión y la autorización de rutas se completa en US-008 y US-009.
- La pantalla UI-A02 (Panel inicial) se apoya en esta historia.
