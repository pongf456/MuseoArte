import type { ResultadoRegistroMuseoExterno } from "../../application/dto"

// Puerto de entrada: caso de uso para registrar un museo externo.
export interface RegistrarMuseoExterno {
  ejecutar(comando: unknown): Promise<ResultadoRegistroMuseoExterno>
}
