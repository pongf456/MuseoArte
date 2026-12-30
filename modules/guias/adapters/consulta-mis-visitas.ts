import { ServicioConsultarMisVisitas } from "../application/servicio-consultar-mis-visitas"
import type { VisitaGuiadaDTO } from "../application/dto"
import { RepositorioGuiasDrizzle } from "./repositorio-guias-drizzle"
import { RepositorioToursDrizzle } from "./repositorio-tours-drizzle"

export function consultarMisVisitas(
  usuarioId: number,
): Promise<VisitaGuiadaDTO[]> {
  return new ServicioConsultarMisVisitas({
    repositorioGuias: new RepositorioGuiasDrizzle(),
    repositorioTours: new RepositorioToursDrizzle(),
  }).ejecutar(usuarioId)
}
