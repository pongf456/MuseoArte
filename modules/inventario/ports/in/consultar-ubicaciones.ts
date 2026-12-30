import type { UbicacionDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para listar las ubicaciones registradas.
export interface ConsultarUbicaciones {
  ejecutar(): Promise<UbicacionDTO[]>
}
