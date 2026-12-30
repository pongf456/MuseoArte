import type { ConvenioDetalleDTO } from "../../application/dto"

// Puerto de entrada: consulta el detalle de un convenio con sus ítems.
export interface ConsultarDetalleConvenio {
  ejecutar(id: unknown): Promise<ConvenioDetalleDTO | null>
}
