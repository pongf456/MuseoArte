import { compararObras } from "../domain/obra"
import type { ConsultarObrasEnTransito } from "../ports/in/consultar-obras-en-transito"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraEnTransitoDTO, type ObraEnTransitoDTO } from "./dto"

export interface DependenciasServicioConsultarObrasEnTransito {
  repositorioObras: RepositorioObras
}

export class ServicioConsultarObrasEnTransito
  implements ConsultarObrasEnTransito
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarObrasEnTransito,
  ) {}

  async ejecutar(): Promise<ObraEnTransitoDTO[]> {
    const obras = await this.dependencias.repositorioObras.listarEnTransito()
    return obras.map(aObraEnTransitoDTO).sort(compararObras)
  }
}
