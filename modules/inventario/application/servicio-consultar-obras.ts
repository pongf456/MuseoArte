import {
  filtrarObras,
  normalizarFiltrosObras,
  type FiltrosObrasEntrada,
} from "../domain/obra"
import type { ConsultarObras } from "../ports/in/consultar-obras"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraResumenDTO, ordenarObrasDTO, type ObraResumenDTO } from "./dto"

export interface DependenciasServicioConsultarObras {
  repositorioObras: RepositorioObras
}

/** Caso de uso reutilizable: obras ordenadas con búsqueda y filtros opcionales. */
export class ServicioConsultarObras implements ConsultarObras {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarObras,
  ) {}

  async ejecutar(filtros?: FiltrosObrasEntrada): Promise<ObraResumenDTO[]> {
    const obras = await this.dependencias.repositorioObras.listar()
    const normalizados = normalizarFiltrosObras(filtros)
    return ordenarObrasDTO(
      filtrarObras(obras, normalizados).map(aObraResumenDTO),
    )
  }
}
