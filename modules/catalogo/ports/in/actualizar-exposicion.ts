import type { ResultadoActualizacionExposicion } from "../../application/dto"

// Puerto de entrada: caso de uso para actualizar una exposición existente.
export interface ActualizarExposicion {
  ejecutar(comando: unknown): Promise<ResultadoActualizacionExposicion>
}
