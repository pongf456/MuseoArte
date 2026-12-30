import {
  MENSAJE_MUSEO_OBRA_NO_EXISTE,
  MENSAJE_MUSEO_OBRA_REQUERIDO,
  MENSAJE_UBICACION_OBRA_NO_EXISTE,
  type DatosNuevaObra,
} from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import type { ErroresValidacionObra } from "./dto"
import type { DatosObraFormulario } from "./esquema-obra"

/** Convierte datos validados del formulario al modelo de persistencia. */
export function aDatosObra(datos: DatosObraFormulario): DatosNuevaObra {
  const displayDate = datos.displayDate.trim()
  return {
    locationId: datos.locationId,
    ownerMuseumId: datos.isOwned ? null : (datos.ownerMuseumId ?? null),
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
}

/** Valida referencias externas de la obra (ubicación y museo propietario). */
export async function erroresReferenciasObra(
  repositorio: RepositorioObras,
  datos: Pick<DatosNuevaObra, "locationId" | "isOwned" | "ownerMuseumId">,
): Promise<ErroresValidacionObra | null> {
  if (!(await repositorio.existeUbicacion(datos.locationId))) {
    return { locationId: MENSAJE_UBICACION_OBRA_NO_EXISTE }
  }

  if (!datos.isOwned) {
    if (datos.ownerMuseumId === null) {
      return { ownerMuseumId: MENSAJE_MUSEO_OBRA_REQUERIDO }
    }
    if (!(await repositorio.existeMuseoExterno(datos.ownerMuseumId))) {
      return { ownerMuseumId: MENSAJE_MUSEO_OBRA_NO_EXISTE }
    }
  }

  return null
}
