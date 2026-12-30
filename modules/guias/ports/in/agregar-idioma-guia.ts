import type { ResultadoAgregarIdiomaGuia } from "../../application/dto"

// Puerto de entrada: añadir un idioma de trabajo al guía autenticado.
export interface AgregarIdiomaGuia {
  ejecutar(
    usuarioId: number,
    comando: unknown,
  ): Promise<ResultadoAgregarIdiomaGuia>
}
