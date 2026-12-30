import type { DetalleVisitaAsignadaDTO } from "../../application/dto"

// Puerto de entrada: detalle de un tour asignado al guía vinculado a un usuario.
export interface ObtenerVisitaAsignada {
  ejecutar(
    usuarioId: number,
    tourId: number,
  ): Promise<DetalleVisitaAsignadaDTO | null>
}
