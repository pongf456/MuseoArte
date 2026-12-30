import { esIdExposicionValido } from "../domain/exposicion"
import type { ConsultarDetalleExposicionGestion } from "../ports/in/consultar-detalle-exposicion-gestion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import type { RepositorioObrasExposicion } from "../ports/out/repositorio-obras-exposicion"
import {
  aExposicionDTO,
  aObraAsignadaDTO,
  type DetalleExposicionGestionDTO,
} from "./dto"

export interface DependenciasServicioConsultarDetalleExposicionGestion {
  repositorioExposiciones: RepositorioGestionExposiciones
  repositorioObrasExposicion: RepositorioObrasExposicion
}

export class ServicioConsultarDetalleExposicionGestion
  implements ConsultarDetalleExposicionGestion
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarDetalleExposicionGestion,
  ) {}

  async ejecutar(id: number): Promise<DetalleExposicionGestionDTO | null> {
    if (!esIdExposicionValido(id)) return null

    const exposicion =
      await this.dependencias.repositorioExposiciones.obtener(id)
    if (!exposicion) return null

    const obras =
      await this.dependencias.repositorioObrasExposicion.listarAsignadas(id)

    return {
      ...aExposicionDTO(exposicion),
      obrasAsignadas: obras.map(aObraAsignadaDTO),
    }
  }
}
