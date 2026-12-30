import type {
  DatosToursReservablesDTO,
  IdiomaDTO,
  TourReservaDTO,
} from "../../application/dto"

// Consulta publicada por guias: tours elegibles para reserva de una fecha e idioma.
export interface ConsultarToursReservables {
  ejecutar(consulta: {
    visitDate: string
    languageId: number
  }): Promise<DatosToursReservablesDTO>
}

// Consulta publicada por guias: datos de un tour concreto con su ocupación.
export interface ObtenerTourReserva {
  ejecutar(consulta: {
    tourId: number
    visitDate: string
  }): Promise<TourReservaDTO | null>
}

// Consulta publicada por guias: idiomas del catálogo para el selector de reservas.
export interface ConsultarIdiomasReserva {
  ejecutar(): Promise<IdiomaDTO[]>
}
