import type { DatosIdiomasGuiaDTO } from "../../application/dto"

// Puerto de entrada: idiomas de trabajo del guía vinculado a un usuario.
export interface ConsultarIdiomasGuia {
  ejecutar(usuarioId: number): Promise<DatosIdiomasGuiaDTO>
}
