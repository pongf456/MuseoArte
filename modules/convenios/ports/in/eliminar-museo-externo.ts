import type { ResultadoEliminacionMuseoExterno } from "../../application/dto"

// Puerto de entrada: caso de uso para eliminar un museo externo sin referencias.
export interface EliminarMuseoExterno {
  ejecutar(comando: unknown): Promise<ResultadoEliminacionMuseoExterno>
}
