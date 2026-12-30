import type { VisitaGuiadaDTO } from "../../application/dto"

// Puerto de entrada: visitas guiadas asignadas al guía vinculado a un usuario.
export interface ConsultarMisVisitas {
  ejecutar(usuarioId: number): Promise<VisitaGuiadaDTO[]>
}
