import type { ConsultarIdiomasGuia } from "../ports/in/consultar-idiomas-guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import {
  aGuiaOpcionDTO,
  aIdiomaDTO,
  type DatosIdiomasGuiaDTO,
} from "./dto"

export interface DependenciasServicioConsultarIdiomasGuia {
  repositorioGuias: RepositorioGuias
}

// Lista los idiomas de trabajo del guía autenticado y el catálogo disponible (U40 / UI-A17).
export class ServicioConsultarIdiomasGuia implements ConsultarIdiomasGuia {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarIdiomasGuia,
  ) {}

  async ejecutar(usuarioId: number): Promise<DatosIdiomasGuiaDTO> {
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      return { guia: null, idiomas: [], disponibles: [] }
    }

    const repositorio = this.dependencias.repositorioGuias
    const guia = await repositorio.obtenerDetallePorUsuario(usuarioId)
    if (!guia) {
      return { guia: null, idiomas: [], disponibles: [] }
    }

    const catalogo = await repositorio.listarIdiomas()
    const asignados = new Set(guia.idiomas.map((idioma) => idioma.id))
    return {
      guia: aGuiaOpcionDTO(guia),
      idiomas: guia.idiomas.map(aIdiomaDTO),
      disponibles: catalogo
        .filter((idioma) => !asignados.has(idioma.id))
        .map(aIdiomaDTO),
    }
  }
}
