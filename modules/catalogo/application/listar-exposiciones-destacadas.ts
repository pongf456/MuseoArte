import {
  aExposicionCatalogo,
  compararExposicionesPorInicio,
  esExposicionDestacada,
  esExposicionValida,
  type ExposicionCatalogo,
} from "../domain/exposicion"
import type { RepositorioExposiciones } from "../ports/out/repositorio-exposiciones"

export interface DependenciasListarExposicionesDestacadas {
  repositorioExposiciones: RepositorioExposiciones
  /** Fecha calendario `YYYY-MM-DD`; si se omite se usa la fecha local actual. */
  hoy?: string
}

function fechaLocalISO(fecha: Date): string {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, "0")
  const dia = String(fecha.getDate()).padStart(2, "0")
  return `${anio}-${mes}-${dia}`
}

/**
 * Caso de uso de exposiciones destacadas: temporales con fin >= hoy,
 * ordenadas por fecha de inicio ascendente.
 */
export async function listarExposicionesDestacadas(
  dependencias: DependenciasListarExposicionesDestacadas,
): Promise<ExposicionCatalogo[]> {
  const { repositorioExposiciones } = dependencias
  const hoy = dependencias.hoy ?? fechaLocalISO(new Date())

  const exposiciones = await repositorioExposiciones.listarDestacadas(hoy)

  return exposiciones
    .filter((exposicion) => esExposicionValida(exposicion))
    .filter((exposicion) => esExposicionDestacada(exposicion, hoy))
    .sort(compararExposicionesPorInicio)
    .map(aExposicionCatalogo)
}
