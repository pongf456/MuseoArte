import type { DatosGestionGuiasDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para consultar guías, candidatos e idiomas.
export interface ConsultarGuias {
  ejecutar(): Promise<DatosGestionGuiasDTO>
}
