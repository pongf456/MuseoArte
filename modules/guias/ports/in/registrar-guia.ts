import type { ResultadoRegistroGuia } from "../../application/dto"

// Puerto de entrada: caso de uso para registrar un guía.
export interface RegistrarGuia {
  ejecutar(comando: unknown): Promise<ResultadoRegistroGuia>
}
