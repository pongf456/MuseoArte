import type { ResultadoActualizarObra } from "../../application/dto"

// Puerto de entrada: caso de uso para actualizar una obra del inventario.
export interface ActualizarObra {
  ejecutar(comando: unknown): Promise<ResultadoActualizarObra>
}
