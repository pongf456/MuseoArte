import { parsearIdConvenio } from "../domain/prestamo"
import type { ConsultarDetalleConvenio } from "../ports/in/consultar-detalle-convenio"
import type { RepositorioConvenios } from "../ports/out/repositorio-convenios"
import { aConvenioDetalleDTO, type ConvenioDetalleDTO } from "./dto"

export interface DependenciasServicioConsultarDetalleConvenio {
  repositorioConvenios: RepositorioConvenios
}

export class ServicioConsultarDetalleConvenio
  implements ConsultarDetalleConvenio
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarDetalleConvenio,
  ) {}

  async ejecutar(id: unknown): Promise<ConvenioDetalleDTO | null> {
    const idNumerico = parsearIdConvenio(id)
    if (idNumerico === null) return null

    const convenio =
      await this.dependencias.repositorioConvenios.obtenerDetalle(idNumerico)
    return convenio ? aConvenioDetalleDTO(convenio) : null
  }
}
