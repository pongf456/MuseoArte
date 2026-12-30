import type { ResultadoRespuestaPrestamo } from "../../application/dto"

// Puerto de entrada: registra la aprobación o el rechazo del museo externo.
export interface RegistrarRespuestaSolicitudPrestamo {
  ejecutar(comando: unknown): Promise<ResultadoRespuestaPrestamo>
}
