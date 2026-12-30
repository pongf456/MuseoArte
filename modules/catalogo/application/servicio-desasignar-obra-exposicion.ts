import {
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  MENSAJE_OBRA_INEXISTENTE,
  MENSAJE_OBRA_NO_ASIGNADA,
  MENSAJE_OBRA_SELECCION_INVALIDA,
  parsearIdExposicionNumero,
  parsearIdObraExposicion,
} from "../domain/exposicion"
import type { DesasignarObraExposicion } from "../ports/in/desasignar-obra-exposicion"
import type { RepositorioObrasExposicion } from "../ports/out/repositorio-obras-exposicion"
import type { ResultadoDesasignarObraExposicion } from "./dto"

export interface DependenciasServicioDesasignarObraExposicion {
  repositorioObrasExposicion: RepositorioObrasExposicion
}

export class ServicioDesasignarObraExposicion
  implements DesasignarObraExposicion
{
  constructor(
    private readonly dependencias: DependenciasServicioDesasignarObraExposicion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoDesasignarObraExposicion> {
    const datos =
      typeof comando === "object" && comando !== null
        ? (comando as { exhibitionId?: unknown; artworkId?: unknown })
        : {}

    const exhibitionId = parsearIdExposicionNumero(datos.exhibitionId)
    if (exhibitionId === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
      }
    }

    const artworkId = parsearIdObraExposicion(datos.artworkId)
    if (artworkId === null) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_OBRA_SELECCION_INVALIDA,
      }
    }

    const resultado =
      await this.dependencias.repositorioObrasExposicion.desasignar(
        exhibitionId,
        artworkId,
      )

    switch (resultado.estado) {
      case "desasociado":
        return { ok: true, exhibitionId, artworkId }
      case "exposicion_no_encontrada":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
        }
      case "obra_no_encontrada":
        return {
          ok: false,
          codigo: "obra_no_encontrada",
          mensaje: MENSAJE_OBRA_INEXISTENTE,
        }
      case "no_encontrado":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_OBRA_NO_ASIGNADA,
        }
    }
  }
}
