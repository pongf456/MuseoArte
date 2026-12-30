import { esFechaISOValida, esIdPositivo } from "../domain/compra-entrada";
import {
  compararToursReserva,
  esTourReservablePara,
  type TourReserva,
} from "../domain/reserva-visita-guiada";
import type { ConsultarToursVisitaGuiada } from "../ports/in/consultar-tours-visita-guiada";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { TourReservableDTO } from "./dto";

export interface DependenciasServicioConsultarToursVisitaGuiada {
  consultaTours: ConsultaToursReserva;
}

export function aTourReservableDTO(tour: TourReserva): TourReservableDTO {
  return {
    id: tour.id,
    guia: {
      id: tour.guia.id,
      names: tour.guia.names,
      surnames: tour.guia.surnames,
    },
    horario: {
      id: tour.horario.id,
      day: tour.horario.day,
      startTime: tour.horario.startTime,
      endTime: tour.horario.endTime,
    },
    maxCapacity: tour.maxCapacity,
    cupoOcupado: tour.cupoOcupado,
    cupoRestante: tour.cupoRestante,
  };
}

export class ServicioConsultarToursVisitaGuiada
  implements ConsultarToursVisitaGuiada
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarToursVisitaGuiada,
  ) {}

  async ejecutar(consulta: {
    visitDate: string;
    languageId: number;
  }): Promise<TourReservableDTO[]> {
    if (
      !consulta ||
      !esFechaISOValida(consulta.visitDate) ||
      !esIdPositivo(consulta.languageId)
    ) {
      return [];
    }

    const datos = await this.dependencias.consultaTours.listarToursDisponibles(
      consulta,
    );
    return datos.tours
      .filter((tour) => esTourReservablePara(tour, consulta))
      .sort(compararToursReserva)
      .map(aTourReservableDTO);
  }
}
