import type { ObraEnTransitoDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para listar obras en tránsito.
export interface ConsultarObrasEnTransito {
  ejecutar(): Promise<ObraEnTransitoDTO[]>
}
