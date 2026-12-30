import type {
  ExposicionCatalogo,
  FiltrosExposiciones,
} from "../../domain/exposicion"

// Puerto de entrada: caso de uso para consultar el catálogo de exposiciones.
export interface ListarExposiciones {
  ejecutar(filtros?: FiltrosExposiciones): Promise<ExposicionCatalogo[]>
}
