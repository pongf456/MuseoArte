import type { ResultadoSeleccionBloquesTrabajo } from "../../application/dto"

// Puerto de entrada: selección de bloques de trabajo por el guía autenticado.
export interface SeleccionarBloquesTrabajo {
  ejecutar(
    usuarioId: number,
    comando: unknown,
  ): Promise<ResultadoSeleccionBloquesTrabajo>
}
