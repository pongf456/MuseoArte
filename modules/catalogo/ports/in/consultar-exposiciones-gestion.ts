import type { ExposicionDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para listar exposiciones en el backoffice.
export interface ConsultarExposicionesGestion {
  ejecutar(): Promise<ExposicionDTO[]>
}
