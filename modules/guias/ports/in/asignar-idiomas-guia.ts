import type { ResultadoAsignacionIdiomas } from "../../application/dto"

// Puerto de entrada: caso de uso para asignar idiomas del catálogo a un guía.
export interface AsignarIdiomasGuia {
  ejecutar(comando: unknown): Promise<ResultadoAsignacionIdiomas>
}
