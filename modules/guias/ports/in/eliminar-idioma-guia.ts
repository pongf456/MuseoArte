import type { ResultadoEliminarIdiomaGuia } from "../../application/dto"

// Puerto de entrada: eliminar un idioma de trabajo del guía autenticado.
export interface EliminarIdiomaGuia {
  ejecutar(
    usuarioId: number,
    comando: unknown,
  ): Promise<ResultadoEliminarIdiomaGuia>
}
