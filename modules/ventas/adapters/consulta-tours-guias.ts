import {
  consultarToursReservables as consultarToursGuias,
  listarIdiomasReserva,
  obtenerTourReserva as obtenerTourGuias,
  type DatosToursReservablesDTO,
  type IdiomaDTO,
  type OcupacionTours,
  type TourReservaDTO,
} from "@/modules/guias";
import {
  compararToursReserva,
  esTourReservablePara,
  validarTourReserva,
  type TourReserva,
} from "../domain/reserva-visita-guiada";
import type {
  ConsultaToursReserva,
  IdiomaReserva,
} from "../ports/out/consulta-tours-reserva";
import { RepositorioBoletosDrizzle } from "./repositorio-boletos-drizzle";

/** Funciones publicadas de guias consumidas por ventas (sin tocar tablas de guias). */
export interface FuenteGuiasReserva {
  listarIdiomas(): Promise<IdiomaDTO[]>;
  consultarToursReservables(
    consulta: { visitDate: string; languageId: number },
    ocupacion: OcupacionTours,
  ): Promise<DatosToursReservablesDTO>;
  obtenerTourReserva(
    consulta: { tourId: number; visitDate: string },
    ocupacion: OcupacionTours,
  ): Promise<TourReservaDTO | null>;
}

const fuenteGuiasPublica: FuenteGuiasReserva = {
  listarIdiomas: () => listarIdiomasReserva(),
  consultarToursReservables: (consulta, ocupacion) =>
    consultarToursGuias(consulta, ocupacion),
  obtenerTourReserva: (consulta, ocupacion) =>
    obtenerTourGuias(consulta, ocupacion),
};

/** Traduce el DTO publicado de guias al DTO propio de ventas. */
export function aTourReservaVenta(dto: TourReservaDTO): TourReserva {
  const tour: TourReserva = {
    id: dto.id,
    guideId: dto.guideId,
    guia: {
      id: dto.guia.id,
      names: dto.guia.names,
      surnames: dto.guia.surnames,
    },
    horario: {
      id: dto.horario.id,
      day: dto.horario.day,
      startTime: dto.horario.startTime,
      endTime: dto.horario.endTime,
    },
    maxCapacity: dto.maxCapacity,
    cupoOcupado: dto.cupoOcupado,
    cupoRestante: dto.cupoRestante,
    idiomas: dto.idiomas.map((idioma) => ({
      id: idioma.id,
      tag: idioma.tag,
    })),
  };
  validarTourReserva(tour);
  return tour;
}

function aIdiomaReserva(idioma: IdiomaDTO): IdiomaReserva {
  return { id: idioma.id, tag: idioma.tag };
}

export class ConsultaToursGuias implements ConsultaToursReserva {
  constructor(
    private readonly fuente: FuenteGuiasReserva = fuenteGuiasPublica,
    private readonly ocupacion: OcupacionTours = new RepositorioBoletosDrizzle(),
  ) {}

  async listarIdiomas(): Promise<IdiomaReserva[]> {
    const idiomas = await this.fuente.listarIdiomas();
    return idiomas.map(aIdiomaReserva);
  }

  async listarToursDisponibles(consulta: {
    visitDate: string;
    languageId: number;
  }): Promise<{ tours: TourReserva[]; idiomas: IdiomaReserva[] }> {
    const datos = await this.fuente.consultarToursReservables(
      consulta,
      this.ocupacion,
    );
    const tours = datos.tours
      .map(aTourReservaVenta)
      .filter((tour) => esTourReservablePara(tour, consulta))
      .sort(compararToursReserva);
    return { tours, idiomas: datos.idiomas.map(aIdiomaReserva) };
  }

  async obtenerTourReserva(consulta: {
    tourId: number;
    visitDate: string;
  }): Promise<TourReserva | null> {
    const dto = await this.fuente.obtenerTourReserva(consulta, this.ocupacion);
    return dto ? aTourReservaVenta(dto) : null;
  }
}
