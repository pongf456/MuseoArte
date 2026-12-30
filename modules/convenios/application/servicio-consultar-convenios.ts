import type { FiltrosConveniosEntrada } from "../domain/consulta-convenio"
import { normalizarFiltrosConvenios } from "../domain/consulta-convenio"
import type { ConsultarConvenios } from "../ports/in/consultar-convenios"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import {
  aConvenioListadoDTO,
  ordenarConveniosDTO,
  type ConvenioListadoDTO,
} from "./dto"

export interface DependenciasServicioConsultarConvenios {
  repositorioConvenios: RepositorioConvenios
}

export class ServicioConsultarConvenios implements ConsultarConvenios {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarConvenios,
  ) {}

  async ejecutar(
    filtrosEntrada: FiltrosConveniosEntrada = {},
  ): Promise<ConvenioListadoDTO[]> {
    const filtros = normalizarFiltrosConvenios(filtrosEntrada)
    const convenios =
      await this.dependencias.repositorioConvenios.listar(filtros)
    return ordenarConveniosDTO(convenios.map(aConvenioListadoDTO))
  }
}
