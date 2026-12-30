import type { ConsultarExposicionesGestion } from "../ports/in/consultar-exposiciones-gestion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import {
  aExposicionDTO,
  ordenarExposicionesDTO,
  type ExposicionDTO,
} from "./dto"

export interface DependenciasServicioConsultarExposicionesGestion {
  repositorioExposiciones: RepositorioGestionExposiciones
}

export class ServicioConsultarExposicionesGestion
  implements ConsultarExposicionesGestion
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarExposicionesGestion,
  ) {}

  async ejecutar(): Promise<ExposicionDTO[]> {
    const exposiciones =
      await this.dependencias.repositorioExposiciones.listar()
    return ordenarExposicionesDTO(exposiciones.map(aExposicionDTO))
  }
}
