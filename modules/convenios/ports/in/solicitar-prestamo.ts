import type { ResultadoSolicitudPrestamo } from "../../application/dto"

// Puerto de entrada: crea una solicitud de préstamo en estado solicitado.
export interface SolicitarPrestamo {
  ejecutar(comando: unknown): Promise<ResultadoSolicitudPrestamo>
}
