import type { ResultadoRegistroExposicion } from "../../application/dto"

// Puerto de entrada: caso de uso para registrar una exposición.
export interface RegistrarExposicion {
  ejecutar(comando: unknown): Promise<ResultadoRegistroExposicion>
}
