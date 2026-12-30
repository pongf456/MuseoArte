import type { ObraResumenDTO } from "../../application/dto"
import type { FiltrosObrasEntrada } from "../../domain/obra"

// Puerto de entrada: consulta reutilizable de obras con filtros opcionales.
export interface ConsultarObras {
  ejecutar(filtros?: FiltrosObrasEntrada): Promise<ObraResumenDTO[]>
}
