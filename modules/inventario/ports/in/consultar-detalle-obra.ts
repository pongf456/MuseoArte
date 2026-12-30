import type { ObraDetalleDTO } from "../../application/dto"

// Puerto de entrada: consulta del detalle de una obra del inventario.
export interface ConsultarDetalleObra {
  ejecutar(id: number): Promise<ObraDetalleDTO | null>
}
