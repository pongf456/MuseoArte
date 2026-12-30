import type { ResultadoEliminacionObra } from "../../application/dto"

// Puerto de entrada: caso de uso para eliminar una obra sin préstamos.
export interface EliminarObra {
  ejecutar(comando: unknown): Promise<ResultadoEliminacionObra>
}
