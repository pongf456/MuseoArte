import { esIdObraValido } from "../domain/obra"
import type { ConsultarDetalleObra } from "../ports/in/consultar-detalle-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraDetalleDTO, type ObraDetalleDTO } from "./dto"

export interface DependenciasServicioConsultarDetalleObra {
  repositorioObras: RepositorioObras
}

/** Caso de uso de detalle: null si el id es inválido o la obra no existe. */
export class ServicioConsultarDetalleObra implements ConsultarDetalleObra {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarDetalleObra,
  ) {}

  async ejecutar(id: number): Promise<ObraDetalleDTO | null> {
    if (!esIdObraValido(id)) return null
    const obra = await this.dependencias.repositorioObras.obtenerPorId(id)
    if (!obra) return null
    return aObraDetalleDTO(obra)
  }
}
