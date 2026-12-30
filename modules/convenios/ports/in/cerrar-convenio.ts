import type { ResultadoCierrePrestamo } from "../../application/dto"

// Puerto de entrada: cierra un convenio formalizado con todas sus obras devueltas.
export interface CerrarConvenio {
  ejecutar(comando: unknown): Promise<ResultadoCierrePrestamo>
}
