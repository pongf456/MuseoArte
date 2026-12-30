import { compararGuias } from "../domain/guia"
import type { ConsultarGuias } from "../ports/in/consultar-guias"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import {
  aGuiaDTO,
  aIdiomaDTO,
  aUsuarioCandidatoDTO,
  type DatosGestionGuiasDTO,
} from "./dto"

export interface DependenciasServicioConsultarGuias {
  repositorioGuias: RepositorioGuias
}

export class ServicioConsultarGuias implements ConsultarGuias {
  constructor(
    private readonly dependencias: DependenciasServicioConsultarGuias,
  ) {}

  async ejecutar(): Promise<DatosGestionGuiasDTO> {
    const repositorio = this.dependencias.repositorioGuias
    const [guias, usuariosCandidatos, idiomas] = await Promise.all([
      repositorio.listarDetalladas(),
      repositorio.listarUsuariosCandidatos(),
      repositorio.listarIdiomas(),
    ])
    return {
      guias: [...guias].sort(compararGuias).map(aGuiaDTO),
      usuariosCandidatos: usuariosCandidatos.map(aUsuarioCandidatoDTO),
      idiomas: idiomas.map(aIdiomaDTO),
    }
  }
}
