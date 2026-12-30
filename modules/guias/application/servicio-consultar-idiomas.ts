import type { ConsultarIdiomasReserva } from "../ports/in/consultar-tours-reservables"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { aIdiomaDTO, type IdiomaDTO } from "./dto"

export interface DependenciasServicioConsultarIdiomasReserva {
  repositorioGuias: RepositorioGuias
}

export class ServicioConsultarIdiomasReserva
  implements ConsultarIdiomasReserva
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarIdiomasReserva,
  ) {}

  async ejecutar(): Promise<IdiomaDTO[]> {
    const idiomas = await this.dependencias.repositorioGuias.listarIdiomas()
    return idiomas.map(aIdiomaDTO)
  }
}
