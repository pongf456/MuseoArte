import {
  aExposicionCatalogo,
  aObraExposicion,
  esExposicionValida,
  esIdExposicionValido,
  esObraValida,
  type ExposicionDetalle,
} from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"

export interface DependenciasConsultarDetalleExposicion {
  repositorioExposiciones: RepositorioExposiciones
}

/**
 * Caso de uso de detalle: exposición válida con sus obras asociadas válidas.
 * Devuelve null si el id es inválido, no existe o la exposición es inválida.
 */
export async function consultarDetalleExposicion(
  dependencias: DependenciasConsultarDetalleExposicion,
  id: number,
): Promise<ExposicionDetalle | null> {
  if (!esIdExposicionValido(id)) return null

  const exposicion =
    await dependencias.repositorioExposiciones.obtenerPorId(id)
  if (!exposicion || !esExposicionValida(exposicion)) return null

  const obras = Array.isArray(exposicion.obras) ? exposicion.obras : []

  return {
    ...aExposicionCatalogo(exposicion),
    obras: obras.filter(esObraValida).map(aObraExposicion),
  }
}
