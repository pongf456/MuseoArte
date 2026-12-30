import type { ResultadoRegistroTransitoItemPrestamo } from "../../application/dto"

// Puerto de entrada: registra en tránsito un ítem de préstamo solicitado.
export interface RegistrarTransitoItemPrestamo {
  ejecutar(comando: unknown): Promise<ResultadoRegistroTransitoItemPrestamo>
}
