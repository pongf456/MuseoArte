import { describe, expect, it } from "vitest";
import {
  MENSAJE_NO_ES_VISITA_GUIADA,
  MENSAJE_VISITA_YA_OCURRIO,
  evaluarCancelacionVisitaGuiada,
  fechaHoyMuseo,
  idTransaccionReembolsoBoleto,
} from "./cancelacion-reserva";

describe("evaluarCancelacionVisitaGuiada", () => {
  const hoy = "2027-01-04";

  it("rechaza boletos sin visita guiada", () => {
    expect(
      evaluarCancelacionVisitaGuiada(
        { tourId: null, visitDate: "2027-02-01" },
        hoy,
      ),
    ).toEqual({
      cancelable: false,
      motivo: "sin_visita_guiada",
      mensaje: MENSAJE_NO_ES_VISITA_GUIADA,
    });
  });

  it("rechaza visitas ya ocurridas", () => {
    expect(
      evaluarCancelacionVisitaGuiada(
        { tourId: 2, visitDate: "2027-01-03" },
        hoy,
      ),
    ).toEqual({
      cancelable: false,
      motivo: "visita_pasada",
      mensaje: MENSAJE_VISITA_YA_OCURRIO,
    });
  });

  it("permite cancelar el mismo día de la visita y fechas futuras", () => {
    expect(
      evaluarCancelacionVisitaGuiada(
        { tourId: 2, visitDate: hoy },
        hoy,
      ),
    ).toEqual({ cancelable: true });
    expect(
      evaluarCancelacionVisitaGuiada(
        { tourId: 2, visitDate: "2027-01-05" },
        hoy,
      ),
    ).toEqual({ cancelable: true });
  });

  it("rechaza fechas inválidas", () => {
    expect(() =>
      evaluarCancelacionVisitaGuiada(
        { tourId: 2, visitDate: "2027-01-04" },
        "2027-02-30",
      ),
    ).toThrow();
    expect(() =>
      evaluarCancelacionVisitaGuiada(
        { tourId: 2, visitDate: "fecha-mala" },
        hoy,
      ),
    ).toThrow();
  });
});

describe("fechaHoyMuseo", () => {
  it("calcula la fecha en America/Bogota sin corrimientos de zona", () => {
    // 03:00 UTC del 29 = 22:00 del 28 en Bogotá (UTC-5).
    expect(fechaHoyMuseo(new Date("2026-12-29T03:00:00.000Z"))).toBe(
      "2026-12-28",
    );
    // 05:00 UTC del 29 = 00:00 del 29 en Bogotá.
    expect(fechaHoyMuseo(new Date("2026-12-29T05:00:00.000Z"))).toBe(
      "2026-12-29",
    );
  });

  it("rechaza instantes inválidos", () => {
    expect(() => fechaHoyMuseo(new Date("invalid"))).toThrow();
  });
});

describe("idTransaccionReembolsoBoleto", () => {
  it("es determinista con el boleto y su fecha de compra", () => {
    const boleto = {
      id: 4,
      purchasedAt: new Date("2026-12-01T15:30:00.000Z"),
    };
    expect(idTransaccionReembolsoBoleto(boleto)).toBe(
      `boleto-4-${boleto.purchasedAt.getTime()}`,
    );
  });
});
