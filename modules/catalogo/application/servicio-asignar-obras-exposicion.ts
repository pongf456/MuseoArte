import {
  MENSAJE_ASIGNACION_SIN_OBRAS,
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  MENSAJE_OBRA_INEXISTENTE,
  MENSAJE_OBRA_SELECCION_INVALIDA,
  MENSAJE_OBRA_YA_ASIGNADA,
  parsearIdExposicionNumero,
  parsearIdObraExposicion,
} from "../domain/exposicion"
import type { AsignarObrasExposicion } from "../ports/in/asignar-obras-exposicion"
import type { RepositorioObrasExposicion } from "../ports/out/repositorio-obras-exposicion"
import type { ResultadoAsignarObrasExposicion } from "./dto"

export interface DependenciasServicioAsignarObrasExposicion {
  repositorioObrasExposicion: RepositorioObrasExposicion
}

export class ServicioAsignarObrasExposicion implements AsignarObrasExposicion {
  constructor(
    private readonly dependencias: DependenciasServicioAsignarObrasExposicion,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoAsignarObrasExposicion> {
    const datos =
      typeof comando === "object" && comando !== null
        ? (comando as { exhibitionId?: unknown; artworkIds?: unknown })
        : {}

    const exhibitionId = parsearIdExposicionNumero(datos.exhibitionId)
    if (exhibitionId === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
      }
    }

    if (!Array.isArray(datos.artworkIds) || datos.artworkIds.length === 0) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_ASIGNACION_SIN_OBRAS,
      }
    }

    const artworkIds: number[] = []
    for (const valor of datos.artworkIds) {
      const id = parsearIdObraExposicion(valor)
      if (id === null) {
        return {
          ok: false,
          codigo: "validacion",
          mensaje: MENSAJE_OBRA_SELECCION_INVALIDA,
        }
      }
      artworkIds.push(id)
    }

    if (new Set(artworkIds).size !== artworkIds.length) {
      return {
        ok: false,
        codigo: "duplicado",
        mensaje: MENSAJE_OBRA_YA_ASIGNADA,
      }
    }

    const resultado = await this.dependencias.repositorioObrasExposicion.asignar(
      exhibitionId,
      artworkIds,
    )

    switch (resultado.estado) {
      case "asignado":
        return { ok: true, exhibitionId, artworkIds }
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
      case "duplicado":
        return {
          ok: false,
          codigo: "duplicado",
          mensaje: MENSAJE_OBRA_YA_ASIGNADA,
        }
    }
  }
}
