import type { ConsultarMuseosExternos } from "../ports/in/consultar-museos-externos"
import type { RepositorioMuseosExternos } from "../ports/out/repositorio-museos-externos"
import {
  aMuseoExternoDTO,
  ordenarMuseosExternosDTO,
  type MuseoExternoDTO,
} from "./dto"

export interface DependenciasServicioConsultarMuseosExternos {
  repositorioMuseosExternos: RepositorioMuseosExternos
}

export class ServicioConsultarMuseosExternos
  implements ConsultarMuseosExternos
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarMuseosExternos,
  ) {}

  async ejecutar(): Promise<MuseoExternoDTO[]> {
    const museos = await this.dependencias.repositorioMuseosExternos.listar()
    return ordenarMuseosExternosDTO(museos.map(aMuseoExternoDTO))
  }
}
