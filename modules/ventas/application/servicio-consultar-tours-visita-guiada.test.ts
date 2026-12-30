import { describe, expect, it, vi } from "vitest";
import type { TourReserva } from "../domain/reserva-visita-guiada";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import { ServicioConsultarToursVisitaGuiada } from "./servicio-consultar-tours-visita-guiada";

function tour(
  id: number,
  startTime: string,
  overrides: Partial<TourReserva> = {},
): TourReserva {
  return {
    id,
    guideId: 4,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id, day: 2, startTime, endTime: "23:00" },
    maxCapacity: 10,
    cupoOcupado: 1,
    cupoRestante: 9,
    idiomas: [{ id: 1, tag: "es" }],
    ...overrides,
  };
}

function crearConsulta(tours: TourReserva[]): ConsultaToursReserva {
  return {
    listarIdiomas: vi.fn(async () => [{ id: 1, tag: "es" }]),
    listarToursDisponibles: vi.fn(async () => ({
      tours,
      idiomas: [{ id: 1, tag: "es" }],
    })),
    obtenerTourReserva: vi.fn(async () => null),
  };
}

describe("ServicioConsultarToursVisitaGuiada", () => {
  it("filtra tours no elegibles y ordena por hora de inicio", async () => {
    const consultaTours = crearConsulta([
      tour(21, "14:00"),
      tour(22, "08:00", {
        horario: { id: 22, day: 3, startTime: "08:00", endTime: "11:00" },
      }),
      tour(23, "07:00", { cupoOcupado: 10, cupoRestante: 0 }),
      tour(24, "09:00", {
        horario: { id: 24, day: 2, startTime: "09:00", endTime: "11:00" },
      }),
    ]);
    const servicio = new ServicioConsultarToursVisitaGuiada({ consultaTours });

    const resultado = await servicio.ejecutar({
      visitDate: "2026-04-14",
      languageId: 1,
    });

    expect(resultado.map((item) => item.id)).toEqual([24, 21]);
    expect(resultado[0]).toMatchObject({
      id: 24,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { id: 24, day: 2, startTime: "09:00", endTime: "11:00" },
      maxCapacity: 10,
      cupoOcupado: 1,
      cupoRestante: 9,
    });
  });

  it("devuelve lista vacía para fecha o idioma inválidos sin consultar el puerto", async () => {
    const consultaTours = crearConsulta([tour(21, "09:00")]);
    const servicio = new ServicioConsultarToursVisitaGuiada({ consultaTours });

    expect(
      await servicio.ejecutar({ visitDate: "2026-13-40", languageId: 1 }),
    ).toEqual([]);
    expect(
      await servicio.ejecutar({ visitDate: "2026-04-14", languageId: 0 }),
    ).toEqual([]);
    expect(consultaTours.listarToursDisponibles).not.toHaveBeenCalled();
  });
});
