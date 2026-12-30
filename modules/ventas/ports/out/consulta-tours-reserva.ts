import type { TourReserva } from "../../domain/reserva-visita-guiada"

export interface IdiomaReserva {
  id: number
  tag: string
}

// Puerto de salida hacia guias (publicado): catálogo de idiomas, tours disponibles
// y un tour concreto con su ocupación por `(tour_id, visit_date)`.
export interface ConsultaToursReserva {
  listarIdiomas(): Promise<IdiomaReserva[]>
  listarToursDisponibles(consulta: {
    visitDate: string
    languageId: number
  }): Promise<{ tours: TourReserva[]; idiomas: IdiomaReserva[] }>
  obtenerTourReserva(consulta: {
    tourId: number
    visitDate: string
  }): Promise<TourReserva | null>
}
