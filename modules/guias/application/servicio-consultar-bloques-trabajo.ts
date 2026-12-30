import { construirBloquesTrabajo } from "../domain/bloque-trabajo"
import type { ConsultarBloquesTrabajo } from "../ports/in/consultar-bloques-trabajo"
import type { RepositorioBloquesTrabajo } from "../ports/out/repositorio-bloques-trabajo"
import {
  aBloqueTrabajoDTO,
  aGuiaOpcionDTO,
  type DatosBloquesTrabajoDTO,
} from "./dto"

export interface DependenciasServicioConsultarBloquesTrabajo {
  repositorioBloquesTrabajo: RepositorioBloquesTrabajo
}

export class ServicioConsultarBloquesTrabajo
  implements ConsultarBloquesTrabajo
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarBloquesTrabajo,
  ) {}

  async ejecutar(usuarioId: number): Promise<DatosBloquesTrabajoDTO> {
    const repositorio = this.dependencias.repositorioBloquesTrabajo
    const [guia, horarios] = await Promise.all([
      repositorio.obtenerGuiaPorUsuario(usuarioId),
      repositorio.listarHorarios(),
    ])

    if (!guia) {
      return {
        guia: null,
        bloques: construirBloquesTrabajo(horarios, []).map(
          aBloqueTrabajoDTO,
        ),
      }
    }

    const tours = await repositorio.listarToursPorGuia(guia.id)
    return {
      guia: aGuiaOpcionDTO(guia),
      bloques: construirBloquesTrabajo(horarios, tours).map(
        aBloqueTrabajoDTO,
      ),
    }
  }
}
