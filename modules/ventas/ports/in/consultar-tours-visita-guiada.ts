import type { ResultadoConsultaToursReserva, TourReservableDTO } from "../../application/dto";

// Puerto de entrada: consulta de tours reservables para una fecha e idioma.
export interface ConsultarToursVisitaGuiada {
  ejecutar(consulta: {
    visitDate: string;
    languageId: number;
  }): Promise<TourReservableDTO[]>;
}

export type { ResultadoConsultaToursReserva };
