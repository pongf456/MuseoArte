import {
  MENSAJE_OBRA_NO_ENCONTRADA,
  MENSAJE_OBRA_NO_EN_TRANSITO,
  MENSAJE_UBICACION_OBRA_NO_EXISTE,
  MENSAJE_UBICACION_OBRA_REQUERIDA,
  parsearIdObra,
} from "../domain/obra"
import { parsearIdUbicacion } from "../domain/ubicacion"
import type { ReubicarObra } from "../ports/in/reubicar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraResumenDTO, type ResultadoReubicarObra } from "./dto"

export interface DependenciasServicioReubicarObra {
  repositorioObras: RepositorioObras
}

const MENSAJE_VALIDACION = "Revisa los datos de la reubicación."

export class ServicioReubicarObra implements ReubicarObra {
  constructor(
    private readonly dependencias: DependenciasServicioReubicarObra,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoReubicarObra> {
    const entrada =
      typeof comando === "object" && comando !== null
        ? (comando as { artworkId?: unknown; locationId?: unknown })
        : {}

    const artworkId = parsearIdObra(entrada.artworkId)
    if (artworkId === null) {
      return {
        ok: false,
        codigo: "no_encontrado",
        mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
      }
    }

    const locationId = parsearIdUbicacion(entrada.locationId)
    if (locationId === null) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: MENSAJE_VALIDACION,
        errores: { locationId: MENSAJE_UBICACION_OBRA_REQUERIDA },
      }
    }

    const resultado = await this.dependencias.repositorioObras.reubicarEnTransito(
      artworkId,
      locationId,
    )
    switch (resultado.estado) {
      case "reubicada":
        return { ok: true, obra: aObraResumenDTO(resultado.obra) }
      case "obra_no_encontrada":
        return {
          ok: false,
          codigo: "no_encontrado",
          mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
        }
      case "no_en_transito":
        return {
          ok: false,
          codigo: "no_en_transito",
          mensaje: MENSAJE_OBRA_NO_EN_TRANSITO,
        }
      case "ubicacion_no_encontrada":
        return {
          ok: false,
          codigo: "validacion",
          mensaje: MENSAJE_VALIDACION,
          errores: { locationId: MENSAJE_UBICACION_OBRA_NO_EXISTE },
        }
    }
  }
}
