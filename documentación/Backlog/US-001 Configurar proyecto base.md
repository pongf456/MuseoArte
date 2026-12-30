---
tipo: historia-de-usuario
id: US-001
epica: "E01 — Habilitadores técnicos"
rol: Equipo de desarrollo
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "Sin proyecto, dependencias y entorno de pruebas no se puede implementar ningún módulo del sistema."
estimacion: 3
dependencias: []
estado: Completada
sprint: 0
creada: 2026-12-29
---

# US-001 — Configurar proyecto base

**Historia:** Como **Equipo de desarrollo**, quiero **disponer de la base del proyecto Next.js con TypeScript, pnpm, Tailwind CSS, shadcn/ui y Vitest** para **construir los módulos del sistema con una base técnica consistente y verificable**.

## Precondiciones

- El repositorio existe y se tienen versiones compatibles de Node.js y pnpm.
- Se conoce la estructura modular definida en el modelado del sistema: `identidad`, `catálogo`, `inventario`, `convenios`, `guías` y `ventas`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** No aplica; configuración del proyecto (`package.json`, `next.config`, `tsconfig.json`, Tailwind, `components.json` y Vitest).
- **Estados o campos clave:** No aplica.
- **Reglas/invariantes:** TypeScript en modo estricto; estructura modular alineada con la arquitectura hexagonal; sin secretos versionados; versiones fijadas en `pnpm-lock`.

## Flujo principal

1. Inicializar la aplicación Next.js con App Router y TypeScript usando pnpm.
2. Configurar Tailwind CSS, shadcn/ui y la resolución de rutas (`@/`).
3. Configurar Vitest con soporte para TypeScript y componentes React.
4. Crear la estructura base de módulos `identidad`, `catálogo`, `inventario`, `convenios`, `guías` y `ventas`.
5. Definir scripts `dev`, `build`, `start`, `test` y `lint` en `package.json`.
6. Verificar que la aplicación compile, arranque y ejecute una prueba de ejemplo.

## Flujos alternos / errores

- Si la instalación de dependencias falla, mostrar el error y no continuar con la configuración.
- Si el build falla por incompatibilidad de versiones, ajustar las versiones y documentar el cambio.
- Si se detecta un archivo de entorno versionado, eliminarlo y añadirlo a `.gitignore`.

## Criterios de aceptación

- [x] Dado un clon limpio del repositorio, cuando se ejecuta `pnpm install` y `pnpm build`, entonces la aplicación compila sin errores.
- [x] Dado el proyecto configurado, cuando se ejecuta `pnpm test`, entonces Vitest se inicia y ejecuta las pruebas existentes.
- [x] Dado el código fuente, cuando se revisa la estructura, entonces existen los seis módulos definidos en la arquitectura.
- [x] Dado el repositorio, cuando se revisa el control de versiones, entonces no se incluyen secretos ni credenciales.

## Notas / riesgos / decisiones pendientes

- Las versiones concretas se fijan al inicializar el proyecto mediante `pnpm-lock`; no se documentan en el stack.
- No se utilizará Playwright; la validación de flujos completos se hará manualmente.
