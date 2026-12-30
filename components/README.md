# Componentes base (Sistema de diseño MuseoArte)

Guía de tokens, tipografías, componentes atómicos (shadcn/ui `base-nova` sobre Base UI) y moléculas propias.

## Tokens

Definidos en `app/globals.css` como variables CSS y expuestos en Tailwind v4 con `@theme inline` (`bg-*`, `text-*`, `border-*`, `ring`).

| Token | Valor | Uso |
| --- | --- | --- |
| `background` | `#FAF9F6` | Fondo general |
| `foreground` | `#1C1917` | Texto principal |
| `card` / `card-foreground` | `#FFFFFF` / `#1C1917` | Tarjetas |
| `popover` / `popover-foreground` | `#FFFFFF` / `#1C1917` | Menús y popovers |
| `primary` / `primary-foreground` | `#6B2737` / `#FAF9F6` | Acción principal (burdeos) |
| `secondary` / `secondary-foreground` | `#EFE9E1` / `#292524` | Acción secundaria |
| `muted` / `muted-foreground` | `#F2F0EC` / `#78716C` | Fondos y texto atenuado |
| `accent` / `accent-foreground` | `#B08D57` / `#1C1917` | Acento decorativo e iconos; no usar como texto sobre fondos claros |
| `destructive` / `destructive-foreground` | `#B91C1C` / `#FAF9F6` | Errores y acciones destructivas |
| `success` / `success-foreground` | `#166534` / `#FAF9F6` | Mensajes de éxito |
| `border` / `input` | `#E5E0D8` | Bordes y campos |
| `ring` | `#6B2737` | Foco visible |

- Radio base: `--radius: 0.625rem`.
- Foco visible: todos los controles usan `focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50`.
- Tema oscuro: bloque `.dark` preparado en `app/globals.css`, no activado.
- Regla: no usar colores arbitrarios (`zinc-*`, `bg-[#...]`). Usar siempre los tokens semánticos.

## Tipografías

Cargadas con `next/font` en `app/layout.tsx` y expuestas como utilidades de Tailwind:

- `font-heading` / `font-serif`: **Cormorant Garamond** (500/600), respaldo Georgia, serif. Títulos y encabezados (`h1`–`h6` la aplican por defecto).
- `font-sans`: **Inter** (400/500/600), respaldo `system-ui`, sans-serif. Cuerpo, formularios, tablas y botones.
- `font-mono`: pila monoespaciada del sistema.

Si la fuente no carga, actúa el respaldo declarado. `display: "swap"` evita texto invisible.

## Componentes atómicos (`components/ui/`)

Generados con shadcn/ui (estilo `base-nova`, primitivas Base UI, sin Radix).

| Componente | Variantes / estados |
| --- | --- |
| `Button` | `variant`: `default`, `outline`, `secondary`, `ghost`, `destructive`, `link`. `size`: `default`, `xs`, `sm`, `lg`, `icon`, `icon-xs`, `icon-sm`, `icon-lg`. Estados: hover, focus-visible, disabled, `aria-invalid`, `aria-expanded`. Iconos con `data-icon="inline-start" | "inline-end"`. |
| `Input` | Foco visible, `disabled`, `aria-invalid` (borde y anillo destructivos). |
| `Label` | Etiqueta con estado `disabled` del control asociado. |
| `Textarea` | Igual que `Input`, con alto adaptable. |
| `Badge` | `variant`: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link`. |
| `Checkbox` | Estados: marcado (`data-checked`), indeterminado, `disabled`, `aria-invalid`, foco visible. |
| `RadioGroup` / `RadioGroupItem` | Selección con indicador, foco visible, `disabled`, `aria-invalid`. |
| `Select` (`SelectTrigger`, `SelectContent`, `SelectItem`, `SelectGroup`, `SelectLabel`, `SelectSeparator`, `SelectValue`) | Teclado y foco gestionados por Base UI. Items siempre dentro de `SelectGroup`. |
| `Separator` | `orientation`: `horizontal` (por defecto), `vertical`. |
| `Skeleton` | Marcador de carga con animación pulsante. |
| `Card` (`CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`, `CardAction`) | Contenedor de contenido; `size`: `default`, `sm`. |
| `Field` (`FieldGroup`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldSet`, `FieldLegend`, `FieldContent`, `FieldTitle`, `FieldSeparator`) | Base de formularios. `data-invalid` en `Field` + `aria-invalid` en el control. |

Adaptaciones Base UI: el CLI generó los archivos directamente contra `@base-ui/react`. No se requirió Radix. `Button` y `Input` aceptan las props nativas de Base UI; los triggers personalizados usan la prop `render` de Base UI en lugar de `asChild`.

## Moléculas propias (`components/`)

### `FormField`

Campo de formulario con etiqueta asociada (`htmlFor`), ayuda, error y éxito.

```tsx
<FormField
  id="correo"
  label="Correo"
  description="Usa un correo institucional"
  error="El correo no es válido"
  success="Correo disponible"
  required
>
  {(control) => <Input {...control} type="email" />}
</FormField>
```

- El render prop entrega `id`, `aria-describedby`, `aria-invalid`, `required`, `disabled`.
- El error se anuncia con `role="alert"` y texto en `text-destructive`; el éxito con `role="status"` y texto en `text-success`. El estado nunca depende solo del color.
- Si hay error, el mensaje de éxito se oculta.

### `SearchBar`

Barra de búsqueda con etiqueta accesible oculta, icono y botón de envío.

- Props: `label`, `placeholder`, `buttonLabel`, `defaultValue`, `onSearch`, `className`.
- Se envía con Enter o con el botón; el término se recorta antes de notificarlo.

### `DatePicker`

Selector de fecha sobre `Input type="date"` con `FormField`.

- Props: `id`, `label`, `value`, `defaultValue`, `min`, `max`, `name`, `onChange`, y las de estado (`description`, `error`, `success`, `required`, `disabled`).
- Se prioriza el control nativo por accesibilidad y simplicidad; no se requirió `date-fns`.

### `Pagination`

Paginación con resumen (`Página X de Y`) y botones Anterior/Siguiente.

- Props: `page`, `totalPages`, `onPageChange`, `className`.
- Los botones se deshabilitan en los límites; el resumen se actualiza con `aria-live="polite"`.

## Accesibilidad y reglas de uso

- Textos en español.
- Todo control interactivo es alcanzable por teclado y muestra foco con `ring`.
- Errores y éxitos se comunican con texto e icono además de color, con `aria-invalid` y `aria-describedby`.
- Usar composición de componentes; preferir variantes existentes antes de añadir clases.
- No añadir estilos ad hoc: layout con utilidades de Tailwind, color y tipografía con tokens.
- Formularios complejos: agrupar `FormField` dentro de `FieldGroup` (o `FieldSet` + `FieldLegend` para grupos de checkbox/radio).
