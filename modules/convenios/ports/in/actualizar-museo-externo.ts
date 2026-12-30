import type { ResultadoActualizacionMuseoExterno } from "../../application/dto"

// Puerto de entrada: caso de uso para actualizar el nombre de un museo externo.
export interface ActualizarMuseoExterno {
  ejecutar(comando: unknown): Promise<ResultadoActualizacionMuseoExterno>
}
