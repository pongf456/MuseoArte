import type { HorarioDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para consultar los horarios registrados.
export interface ConsultarHorarios {
  ejecutar(): Promise<HorarioDTO[]>
}
