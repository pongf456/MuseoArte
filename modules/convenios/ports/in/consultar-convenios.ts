import type { ConvenioListadoDTO } from "../../application/dto"
import type { FiltrosConveniosEntrada } from "../../domain/consulta-convenio"

// Puerto de entrada: lista convenios de préstamo para el backoffice.
export interface ConsultarConvenios {
  ejecutar(filtros?: FiltrosConveniosEntrada): Promise<ConvenioListadoDTO[]>
}
