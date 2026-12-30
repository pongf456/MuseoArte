import type { ResultadoAsignarObrasExposicion } from "../../application/dto"

// Puerto de entrada: asignar una o varias obras a una exposición.
export interface AsignarObrasExposicion {
  ejecutar(comando: unknown): Promise<ResultadoAsignarObrasExposicion>
}
