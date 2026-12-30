import {
  MENSAJE_MUSEO_OBRA_NO_EXISTE,
  MENSAJE_MUSEO_OBRA_REQUERIDO,
  MENSAJE_UBICACION_OBRA_NO_EXISTE,
  type DatosNuevaObra,
} from "../domain/obra"
import type { RegistrarObra } from "../ports/in/registrar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { aObraResumenDTO, type ResultadoRegistroObra } from "./dto"
import { erroresValidacionObra, esquemaNuevaObra } from "./esquema-obra"

export interface DependenciasServicioRegistrarObra {
  repositorioObras: RepositorioObras
}

export class ServicioRegistrarObra implements RegistrarObra {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarObra,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroObra> {
    const entrada =
      typeof comando === "object" &&
      comando !== null &&
      (comando as { displayDate?: unknown }).displayDate == null
        ? { ...comando, displayDate: "" }
        : comando
    const parseo = esquemaNuevaObra.safeParse(entrada)
    if (!parseo.success) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la obra.",
        errores: erroresValidacionObra(parseo.error),
      }
    }

    const datos = parseo.data
    const repositorio = this.dependencias.repositorioObras
    if (!(await repositorio.existeUbicacion(datos.locationId))) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos de la obra.",
        errores: { locationId: MENSAJE_UBICACION_OBRA_NO_EXISTE },
      }
    }

    const ownerMuseumId = datos.isOwned ? null : (datos.ownerMuseumId ?? null)
    if (!datos.isOwned) {
      if (ownerMuseumId === null) {
        return {
          ok: false,
          codigo: "validacion",
          mensaje: "Revisa los datos de la obra.",
          errores: { ownerMuseumId: MENSAJE_MUSEO_OBRA_REQUERIDO },
        }
      }
      if (!(await repositorio.existeMuseoExterno(ownerMuseumId))) {
        return {
          ok: false,
          codigo: "validacion",
          mensaje: "Revisa los datos de la obra.",
          errores: { ownerMuseumId: MENSAJE_MUSEO_OBRA_NO_EXISTE },
        }
      }
    }

    const displayDate = datos.displayDate.trim()
    const nuevaObra: DatosNuevaObra = {
      locationId: datos.locationId,
      ownerMuseumId,
      name: datos.name,
      type: datos.type,
      author: datos.author,
      conservationStatus: datos.conservationStatus,
      creationYear: datos.creationYear,
      displayDate: displayDate === "" ? null : displayDate,
      isOwned: datos.isOwned,
      insuredValue: datos.insuredValue,
      artisticMovement: datos.artisticMovement,
    }
    const creada = await repositorio.crear(nuevaObra)
    return { ok: true, obra: aObraResumenDTO(creada) }
  }
}
