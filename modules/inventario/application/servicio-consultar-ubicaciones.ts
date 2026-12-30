import { esTipoUbicacion } from "../domain/ubicacion"
import type { ConsultarUbicaciones } from "../ports/in/consultar-ubicaciones"
import type { RepositorioUbicaciones } from "../ports/out/repositorio-ubicaciones"
import {
  aUbicacionDTO,
  ordenarUbicacionesDTO,
  type UbicacionDTO,
} from "./dto"

export interface DependenciasServicioConsultarUbicaciones {
  repositorioUbicaciones: RepositorioUbicaciones
}

export class ServicioConsultarUbicaciones implements ConsultarUbicaciones {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarUbicaciones,
  ) {}

  async ejecutar(): Promise<UbicacionDTO[]> {
    const ubicaciones = await this.dependencias.repositorioUbicaciones.listar()
    return ordenarUbicacionesDTO(
      ubicaciones
        .filter((ubicacion) => esTipoUbicacion(ubicacion.type))
        .map(aUbicacionDTO),
    )
  }
}
