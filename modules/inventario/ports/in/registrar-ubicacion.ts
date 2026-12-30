import type { ResultadoRegistroUbicacion } from "../../application/dto"

// Puerto de entrada: caso de uso para registrar una ubicación.
export interface RegistrarUbicacion {
  ejecutar(comando: unknown): Promise<ResultadoRegistroUbicacion>
}
