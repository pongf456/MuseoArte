import type { ResultadoFormalizacionPrestamo } from "../../application/dto"

// Puerto de entrada: formaliza un convenio aprobado registrando su firma.
export interface FormalizarConvenio {
  ejecutar(comando: unknown): Promise<ResultadoFormalizacionPrestamo>
}
