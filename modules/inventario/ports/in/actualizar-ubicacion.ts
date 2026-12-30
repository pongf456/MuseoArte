import type { ResultadoActualizacionUbicacion } from "../../application/dto"

// Puerto de entrada: caso de uso para actualizar nombre o tipo de una ubicación.
export interface ActualizarUbicacion {
  ejecutar(comando: unknown): Promise<ResultadoActualizacionUbicacion>
}
