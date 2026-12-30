// Puerto de salida: persistencia de exposiciones.
import type {
  Exposicion,
  ExposicionDetalle,
  FiltrosExposiciones,
} from "../../domain/exposicion"

export interface RepositorioExposiciones {
  listarDestacadas(hoy: string): Promise<Exposicion[]>
  listar(filtros?: FiltrosExposiciones): Promise<Exposicion[]>
  obtenerPorId(id: number): Promise<ExposicionDetalle | null>
}
