import { describe, expect, it, vi } from "vitest";
import type {
  DatosToursReservablesDTO,
  IdiomaDTO,
  OcupacionTours,
  TourReservaDTO,
} from "@/modules/guias";
import {
  ConsultaToursGuias,
  aTourReservaVenta,
} from "./consulta-tours-guias";

function tourDTO(overrides: Partial<TourReservaDTO> = {}): TourReservaDTO {
  return {
    id: 20,
    guideId: 4,
    maxCapacity: 10,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
    idiomas: [
      { id: 1, tag: "es" },
      { id: 2, tag: "en" },
    ],
    cupoOcupado: 7,
    cupoRestante: 3,
    ...overrides,
  };
}

function crearFuente(
  datos: DatosToursReservablesDTO,
  tourConcreto: TourReservaDTO | null = null,
) {
  return {
    listarIdiomas: vi.fn(async (): Promise<IdiomaDTO[]> => datos.idiomas),
    consultarToursReservables: vi.fn(async () => datos),
    obtenerTourReserva: vi.fn(async () => tourConcreto),
  };
}

describe("adaptador ConsultaToursGuias", () => {
  it("traduce el DTO publicado de guias al DTO propio de ventas", () => {
    const traducido = aTourReservaVenta(tourDTO());
    expect(traducido).toEqual({
      id: 20,
      guideId: 4,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      maxCapacity: 10,
      cupoOcupado: 7,
      cupoRestante: 3,
      idiomas: [
        { id: 1, tag: "es" },
        { id: 2, tag: "en" },
      ],
    });
  });

  it("rechaza DTO de guias con cupo restante inconsistente", () => {
    expect(() =>
      aTourReservaVenta(tourDTO({ cupoRestante: 1 })),
    ).toThrow(/tour reservable/);
  });

  it("pasa la ocupación al puerto publicado y ordena/filtra tours disponibles", async () => {
    const fuente = crearFuente({
      idiomas: [
        { id: 1, tag: "es" },
        { id: 2, tag: "en" },
      ],
      tours: [
        tourDTO({
          id: 20,
          horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
        }),
        tourDTO({
          id: 21,
          horario: {
            id: 8,
            day: 2,
            startTime: "14:00",
            endTime: "15:00",
          },
        }),
        tourDTO({
          id: 22,
          horario: { id: 9, day: 3, startTime: "08:00", endTime: "09:00" },
        }),
        tourDTO({
          id: 23,
          cupoOcupado: 10,
          cupoRestante: 0,
        }),
        tourDTO({
          id: 24,
          idiomas: [{ id: 1, tag: "es" }],
        }),
      ],
    });
    const ocupacion: OcupacionTours = {
      contarOcupadosPorTour: vi.fn(async () => ({})),
    };
    const adaptador = new ConsultaToursGuias(fuente, ocupacion);

    const resultado = await adaptador.listarToursDisponibles({
      visitDate: "2026-04-14",
      languageId: 2,
    });

    expect(fuente.consultarToursReservables).toHaveBeenCalledWith(
      { visitDate: "2026-04-14", languageId: 2 },
      ocupacion,
    );
    expect(resultado.tours.map((tour) => tour.id)).toEqual([20, 21]);
    expect(resultado.idiomas).toEqual([
      { id: 1, tag: "es" },
      { id: 2, tag: "en" },
    ]);
  });

  it("lista idiomas y obtiene un tour concreto", async () => {
    const fuente = crearFuente(
      { idiomas: [{ id: 1, tag: "es" }], tours: [] },
      tourDTO(),
    );
    const ocupacion: OcupacionTours = {
      contarOcupadosPorTour: vi.fn(async () => ({})),
    };
    const adaptador = new ConsultaToursGuias(fuente, ocupacion);

    expect(await adaptador.listarIdiomas()).toEqual([{ id: 1, tag: "es" }]);
    const tour = await adaptador.obtenerTourReserva({
      tourId: 20,
      visitDate: "2026-04-14",
    });
    expect(tour?.id).toBe(20);
    expect(tour?.idiomas).toHaveLength(2);
    expect(fuente.obtenerTourReserva).toHaveBeenCalledWith(
      { tourId: 20, visitDate: "2026-04-14" },
      ocupacion,
    );
  });
});
