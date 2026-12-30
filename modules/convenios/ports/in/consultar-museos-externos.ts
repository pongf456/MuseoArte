import type { MuseoExternoDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para listar los museos externos registrados.
export interface ConsultarMuseosExternos {
  ejecutar(): Promise<MuseoExternoDTO[]>
}
