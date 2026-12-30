import { describe, expect, it } from "vitest";
import {
  ErrorCupoInsuficiente,
  MENSAJE_CUPO_AGOTADO,
  MENSAJE_HORARIO_NO_COINCIDE,
  MENSAJE_IDIOMA_NO_DISPONIBLE,
  MENSAJE_TOUR_NO_DISPONIBLE,
  calcularCupoRestanteTour,
  compararToursReserva,
  diaSemanaDeFecha,
  esTourReservaValido,
  esTourReservablePara,
  guiaDominaIdioma,
  horarioCoincideConFecha,
  mensajeCupoInsuficiente,
  validarCantidadReserva,
  validarTourReserva,
  type TourReserva,
} from "./reserva-visita-guiada";

function tourBase(overrides: Partial<TourReserva> = {}): TourReserva {
  return {
    id: 20,
    guideId: 4,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: {
      id: 7,
      day: 2,
      startTime: "09:00",
      endTime: "11:00",
    },
    maxCapacity: 10,
    cupoOcupado: 8,
    cupoRestante: 2,
    idiomas: [
      { id: 1, tag: "es" },
      { id: 2, tag: "en" },
    ],
    ...overrides,
  };
}

describe("dominio de reserva de visita guiada", () => {
  it("calcula el día ISO de una fecha YYYY-MM-DD sin zona horaria", () => {
    expect(diaSemanaDeFecha("2026-04-13")).toBe(1);
    expect(diaSemanaDeFecha("2026-04-14")).toBe(2);
    expect(diaSemanaDeFecha("2026-04-19")).toBe(7);
    expect(diaSemanaDeFecha("2026-02-30")).toBeNull();
    expect(diaSemanaDeFecha("14/04/2026")).toBeNull();
  });

  it("valida la estructura de un tour reservable", () => {
    expect(esTourReservaValido(tourBase())).toBe(true);
    expect(() => validarTourReserva(tourBase())).not.toThrow();

    expect(esTourReservaValido(tourBase({ id: 0 }))).toBe(false);
    expect(
      esTourReservaValido(
        tourBase({ cupoOcupado: 8, cupoRestante: 5 }),
      ),
    ).toBe(false);
    expect(
      esTourReservaValido(
        tourBase({
          horario: { id: 7, day: 8, startTime: "09:00", endTime: "11:00" },
        }),
      ),
    ).toBe(false);
    expect(
      esTourReservaValido(
        tourBase({
          horario: { id: 7, day: 2, startTime: "11:00", endTime: "09:00" },
        }),
      ),
    ).toBe(false);
    expect(() =>
      validarTourReserva(tourBase({ guia: { id: 4, names: "", surnames: "V" } })),
    ).toThrow("tour reservable");
  });

  it("calcula cupo restante y nunca devuelve valores negativos", () => {
    expect(calcularCupoRestanteTour(10, 3)).toBe(7);
    expect(calcularCupoRestanteTour(10, 12)).toBe(0);
    expect(calcularCupoRestanteTour(10, -5)).toBe(10);
  });

  it("compara el día del horario con el día de la fecha de visita", () => {
    const tour = tourBase();
    expect(horarioCoincideConFecha(tour, "2026-04-14")).toBe(true);
    expect(horarioCoincideConFecha(tour, "2026-04-15")).toBe(false);
    expect(horarioCoincideConFecha(tour, "fecha-invalida")).toBe(false);
  });

  it("exige que el guía domine el idioma seleccionado", () => {
    const tour = tourBase();
    expect(guiaDominaIdioma(tour, 1)).toBe(true);
    expect(guiaDominaIdioma(tour, 3)).toBe(false);
    expect(
      guiaDominaIdioma(tourBase({ idiomas: [] }), 1),
    ).toBe(false);
  });

  it("determina cuándo un tour es reservable para fecha e idioma", () => {
    const opciones = { visitDate: "2026-04-14", languageId: 1 };
    expect(esTourReservablePara(tourBase(), opciones)).toBe(true);

    expect(
      esTourReservablePara(
        tourBase({ horario: { ...tourBase().horario, day: 3 } }),
        opciones,
      ),
    ).toBe(false);
    expect(
      esTourReservablePara(tourBase({ idiomas: [{ id: 2, tag: "en" }] }), opciones),
    ).toBe(false);
    expect(
      esTourReservablePara(
        tourBase({ cupoOcupado: 10, cupoRestante: 0 }),
        opciones,
      ),
    ).toBe(false);
    expect(esTourReservablePara(tourBase(), { ...opciones, visitDate: "x" })).toBe(
      false,
    );
  });

  it("valida cantidad entre 1 y 10 y nunca mayor al cupo restante", () => {
    expect(validarCantidadReserva(1, 2)).toBeNull();
    expect(validarCantidadReserva(2, 2)).toBeNull();
    expect(validarCantidadReserva(0, 2)).toBe(
      "Ingresa una cantidad entre 1 y 10.",
    );
    expect(validarCantidadReserva(11, 20)).toBe(
      "Ingresa una cantidad entre 1 y 10.",
    );
    expect(validarCantidadReserva(3, 2)).toBe(mensajeCupoInsuficiente(2));
    expect(validarCantidadReserva(3, 2)).toMatch(/Solo quedan 2 cupos/);
    expect(validarCantidadReserva(1, 0)).toBe(MENSAJE_CUPO_AGOTADO);
    expect(validarCantidadReserva(1, 1)).toBeNull();
    expect(mensajeCupoInsuficiente(1)).toMatch(/Solo queda 1 cupo/);
  });

  it("ordena tours por hora de inicio, hora de fin, guía e id", () => {
    const tarde = tourBase({
      id: 21,
      horario: { id: 8, day: 2, startTime: "14:00", endTime: "15:00" },
    });
    const manana = tourBase({
      id: 22,
      horario: { id: 9, day: 2, startTime: "09:00", endTime: "10:00" },
    });
    const mananaTemprano = tourBase({
      id: 23,
      horario: { id: 10, day: 2, startTime: "08:00", endTime: "09:00" },
    });
    const ordenados = [tarde, manana, mananaTemprano].sort(compararToursReserva);
    expect(ordenados.map((tour) => tour.id)).toEqual([23, 22, 21]);
  });

  it("expone las constantes y mensajes de reserva", () => {
    const error = new ErrorCupoInsuficiente(1);
    expect(error).toBeInstanceOf(Error);
    expect(error.cupoDisponible).toBe(1);
    expect(error.message).toMatch(/Solo queda 1 cupo/);
    expect(MENSAJE_TOUR_NO_DISPONIBLE).toMatch(/tour/i);
    expect(MENSAJE_IDIOMA_NO_DISPONIBLE).toMatch(/idioma/i);
    expect(MENSAJE_HORARIO_NO_COINCIDE).toMatch(/día/i);
  });
});
