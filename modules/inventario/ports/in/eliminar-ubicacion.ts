import type { ResultadoEliminacionUbicacion } from "../../application/dto"

// Puerto de entrada: caso de uso para eliminar una ubicación sin obras asignadas.
export interface EliminarUbicacion {
  ejecutar(comando: unknown): Promise<ResultadoEliminacionUbicacion>
}
