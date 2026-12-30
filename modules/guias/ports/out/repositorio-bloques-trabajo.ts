import type { Guia } from "../../domain/guia"
import type { Horario } from "../../domain/horario"
import type {
  DatosVisitaGuiada,
  VisitaGuiada,
} from "../../domain/visita-guiada"

// Puerto de salida: persistencia de selección de bloques de trabajo del guía.
export interface RepositorioBloquesTrabajo {
  obtenerGuiaPorUsuario(userId: number): Promise<Guia | null>
  listarHorarios(): Promise<Horario[]>
  listarToursPorGuia(guideId: number): Promise<VisitaGuiada[]>
  crearTours(datos: DatosVisitaGuiada[]): Promise<VisitaGuiada[]>
}
