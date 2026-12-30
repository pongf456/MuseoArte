---
tipo: historia-de-usuario
id: US-011
epica: "E03 — Portal público"
rol: Visitante
casos_de_uso: []
prioridad: Must
justificacion_prioridad: "Es el punto de entrada público para elegir una exposición y continuar con compra o reserva."
estimacion: 3
dependencias: [US-002, US-004]
estado: Completada
sprint: 2
creada: 2026-12-29
---

# US-011 — Consultar catálogo de exposiciones

**Historia:** Como **Visitante**, quiero **consultar y filtrar el catálogo de exposiciones permanentes y temporales** para **encontrar una exposición de mi interés antes de comprar o reservar**.

## Precondiciones

- US-002 y US-004 completadas.
- Exposiciones cargadas en `exhibitions`.

## Datos relevantes / entidades afectadas

- **Tablas/entidades:** `exhibitions`, `exhibitions_artworks`, `artworks`.
- **Estados o campos clave:** `title`, `type`, `start_date`, `end_date`, `ticket_price`; cantidad de obras asociadas.
- **Reglas/invariantes:** las permanentes no muestran fechas; las temporales muestran inicio y fin con `end_date > start_date`; acceso público sin autenticación.

## Flujo principal

1. El visitante accede a `/exposiciones`.
2. El sistema lista las exposiciones con título, tipo, fechas cuando aplica y precio base.
3. El visitante puede buscar por título y filtrar por tipo (permanente/temporal).
4. El sistema actualiza el listado según los filtros.
5. Al seleccionar una exposición, el sistema navega a `/exposiciones/[id]`.

## Flujos alternos / errores

- Si no hay resultados para los filtros, mostrar estado vacío con opción de limpiar filtros.
- Si la carga falla, mostrar mensaje de error comprensible.
- Si no existen exposiciones, mostrar estado vacío con mensaje claro.

## Criterios de aceptación

- [ ] Dado el catálogo con exposiciones permanentes y temporales, cuando el visitante abre `/exposiciones`, entonces se listan ambos tipos con su información principal.
- [ ] Dado el catálogo, cuando el visitante filtra por tipo o busca por título, entonces solo ve las exposiciones que coinciden.
- [ ] Dada una exposición permanente, cuando se muestra en el catálogo, entonces no se muestran fechas de inicio ni fin.
- [ ] Dado un visitante sin sesión, cuando consulta el catálogo, entonces puede verlo y abrir el detalle sin autenticarse.

## Notas / riesgos / decisiones pendientes

- Corresponde a la pantalla UI-P02; no tiene caso de uso numerado en el diagrama de cliente.
- La paginación se aplica si el volumen de exposiciones lo requiere.
