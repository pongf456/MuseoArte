import type { ConsultarItemsPendientesTransito } from "../ports/in/consultar-items-pendientes-transito"
import type { RepositorioPrestamos } from "../ports/out/repositorio-prestamos"
import {
  aItemPrestamoPendienteDTO,
  type ItemPrestamoPendienteDTO,
} from "./dto"

export interface DependenciasServicioConsultarItemsPendientesTransito {
  repositorioPrestamos: RepositorioPrestamos
}

export class ServicioConsultarItemsPendientesTransito
  implements ConsultarItemsPendientesTransito
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarItemsPendientesTransito,
  ) {}

  async ejecutar(): Promise<ItemPrestamoPendienteDTO[]> {
    const items =
      await this.dependencias.repositorioPrestamos.listarItemsPendientesTransito()
    return items.map(aItemPrestamoPendienteDTO)
  }
}
