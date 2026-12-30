import type { DetalleExposicionGestionDTO } from "../../application/dto"

// Puerto de entrada: detalle de exposición con sus obras asignadas en backoffice.
export interface ConsultarDetalleExposicionGestion {
  ejecutar(id: number): Promise<DetalleExposicionGestionDTO | null>
}
