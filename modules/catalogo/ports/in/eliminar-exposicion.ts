import type { ResultadoEliminacionExposicion } from "../../application/dto"

// Puerto de entrada: caso de uso para cancelar (eliminar) una exposición.
export interface EliminarExposicion {
  ejecutar(comando: unknown): Promise<ResultadoEliminacionExposicion>
}
