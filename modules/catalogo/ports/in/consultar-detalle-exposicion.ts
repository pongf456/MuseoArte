// Puerto de entrada: caso de uso para consultar el detalle de una exposición.
import type { ExposicionDetalle } from "../../domain/exposicion"

export interface ConsultarDetalleExposicion {
  ejecutar(id: number): Promise<ExposicionDetalle | null>
}
