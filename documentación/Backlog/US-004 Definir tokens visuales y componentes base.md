---
tipo: historia-de-usuario
id: US-004
epica: "E01 — Habilitadores técnicos"
rol: Equipo de desarrollo
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "Todas las pantallas dependen de los tokens, tipografías y componentes accesibles definidos en el diseño de interfaces."
estimacion: 3
dependencias: [US-001]
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-004 — Definir tokens visuales y componentes base

**Historia:** Como **Equipo de desarrollo**, quiero **configurar la paleta, tipografías y componentes atómicos de shadcn/ui** para **garantizar consistencia visual, accesibilidad y reutilización en todo el sistema**.

## Precondiciones

- US-001 completada.
- Documento `Diseño de las interfaces de usuario.md` como referencia de identidad visual y catálogo de componentes.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; tokens CSS, configuración de Tailwind, componentes de `components/ui`.
- **Estados o campos clave:** tokens `background`, `foreground`, `card`, `primary`, `secondary`, `muted`, `accent`, `destructive`, `border`, `ring`.
- **Reglas/invariantes:** contraste mínimo AA; estados comunicados con texto y color; foco visible; idioma de interfaz en español.

## Flujo principal

1. Definir los tokens de color de la paleta de MuseoArte en el tema de shadcn/ui.
2. Cargar Cormorant Garamond e Inter mediante `next/font` con sus respaldos.
3. Instalar y configurar los componentes atómicos base: `Button`, `Input`, `Label`, `Badge`, `Checkbox`, `Select`, `Separator`, `Skeleton`, entre otros.
4. Implementar moléculas base: campo de formulario, barra de búsqueda, selector de fecha y paginación.
5. Documentar variantes y estados de los componentes.

## Flujos alternos / errores

- Si una fuente falla al cargar, aplicar la fuente de respaldo definida.
- Si un componente no cumple navegación por teclado o contraste, corregir su variante antes de usarlo.

## Criterios de aceptación

- [x] Dado el tema configurado, cuando se revisan los tokens, entonces coinciden con la paleta y tipografías del diseño de interfaces.
- [x] Dado un formulario base, cuando se navega con teclado, entonces todos los campos y botones son alcanzables con foco visible.
- [x] Dado un estado de error o éxito, cuando se muestra en pantalla, entonces se comunica con texto y color, no solo con color.
- [x] Dado un componente atómico, cuando se usa en una página, entonces respeta los tokens definidos sin estilos ad hoc.

## Notas / riesgos / decisiones pendientes

- El tema oscuro no se implementa inicialmente; la estructura de tokens debe permitir añadirlo después.
- Se sigue el enfoque de Atomic Design y la librería shadcn/ui definidos en la fase 4.
