import type {
  DatosGestionVisitasGuiadasDTO,
  ResultadoProgramarVisitaGuiada,
} from "../application/dto"
import { ServicioConsultarVisitasGuiadas } from "../application/servicio-consultar-visitas-guiadas"
import { ServicioProgramarVisitaGuiada } from "../application/servicio-programar-visita-guiada"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import type { RepositorioTours } from "../ports/out/repositorio-tours"
import { RepositorioGuiasDrizzle } from "./repositorio-guias-drizzle"
import { RepositorioHorariosDrizzle } from "./repositorio-horarios-drizzle"
import { RepositorioToursDrizzle } from "./repositorio-tours-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioTours: RepositorioTours = new RepositorioToursDrizzle()
const repositorioGuias: RepositorioGuias = new RepositorioGuiasDrizzle()
const repositorioHorarios: RepositorioHorarios =
  new RepositorioHorariosDrizzle()

export function consultarVisitasGuiadas(): Promise<DatosGestionVisitasGuiadasDTO> {
  return new ServicioConsultarVisitasGuiadas({
    repositorioTours,
    repositorioGuias,
    repositorioHorarios,
  }).ejecutar()
}

export function programarVisitaGuiada(
  comando: unknown,
): Promise<ResultadoProgramarVisitaGuiada> {
  return new ServicioProgramarVisitaGuiada({
    repositorioTours,
    repositorioGuias,
    repositorioHorarios,
  }).ejecutar(comando)
}
