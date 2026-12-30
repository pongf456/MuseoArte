import type {
  DatosVisitaGuiada,
  VisitaGuiada,
  VisitaGuiadaDetalle,
} from "../../domain/visita-guiada"

// Puerto de salida: persistencia de visitas guiadas (`tours` con guía y horario).
export interface RepositorioTours {
  listarDetalladas(): Promise<VisitaGuiadaDetalle[]>
  obtenerDetallePorGuia(
    id: number,
    guideId: number,
  ): Promise<VisitaGuiadaDetalle | null>
  existeDuplicado(guideId: number, scheduleId: number): Promise<boolean>
  crear(datos: DatosVisitaGuiada): Promise<VisitaGuiada>
}
