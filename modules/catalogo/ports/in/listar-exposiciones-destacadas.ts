import type { ExposicionCatalogo } from "../../domain/exposicion"

// Puerto de entrada: caso de uso para consultar exposiciones destacadas.
export interface ListarExposicionesDestacadas {
  ejecutar(hoy?: string): Promise<ExposicionCatalogo[]>
}
