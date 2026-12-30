import type {
  ObraDetalleDTO,
  ObraEnTransitoDTO,
  ObraResumenDTO,
} from "../application/dto"
import { ServicioConsultarDetalleObra } from "../application/servicio-consultar-detalle-obra"
import { ServicioConsultarObras } from "../application/servicio-consultar-obras"
import { ServicioConsultarObrasEnTransito } from "../application/servicio-consultar-obras-en-transito"
import type { FiltrosObrasEntrada } from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { RepositorioObrasDrizzle } from "./repositorio-obras-drizzle"

// Composición reutilizable por el backoffice de obras y futuros selectores (US-026).
const repositorioObras: RepositorioObras = new RepositorioObrasDrizzle()

export function consultarObras(
  filtros?: FiltrosObrasEntrada,
): Promise<ObraResumenDTO[]> {
  return new ServicioConsultarObras({ repositorioObras }).ejecutar(filtros)
}

export function consultarObrasEnTransito(): Promise<ObraEnTransitoDTO[]> {
  return new ServicioConsultarObrasEnTransito({ repositorioObras }).ejecutar()
}

export function obtenerDetalleObra(
  id: number,
): Promise<ObraDetalleDTO | null> {
  return new ServicioConsultarDetalleObra({ repositorioObras }).ejecutar(id)
}
