import { describe, expect, it } from "vitest";
import {
  CANTIDAD_MAXIMA_ENTRADAS,
  esCantidadEntradasValida,
  esExposicionVendible,
  esFechaISOValida,
  normalizarVisitante,
  validarExposicionVenta,
  validarVisitante,
  type ExposicionVenta,
} from "./compra-entrada";

const temporal: ExposicionVenta = {
  id: 3,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
};

const permanente: ExposicionVenta = {
  id: 4,
  title: "Colección permanente",
  type: "permanent",
  startDate: null,
  endDate: null,
  ticketPrice: 0,
};

describe("vendibilidad de exposiciones", () => {
  it("acepta una exposición temporal en sus fechas límite inclusivas", () => {
    expect(esExposicionVendible(temporal, "2026-03-15")).toBe(true);
    expect(esExposicionVendible(temporal, "2026-05-01")).toBe(true);
    expect(esExposicionVendible(temporal, "2026-06-30")).toBe(true);
  });

  it("rechaza una exposición temporal fuera de su rango", () => {
    expect(esExposicionVendible(temporal, "2026-03-14")).toBe(false);
    expect(esExposicionVendible(temporal, "2026-07-01")).toBe(false);
    expect(esExposicionVendible(temporal, "15/03/2026")).toBe(false);
  });

  it("acepta una exposición permanente en cualquier fecha válida", () => {
    expect(esExposicionVendible(permanente, "2026-01-15")).toBe(true);
    expect(esExposicionVendible(permanente, "2030-12-31")).toBe(true);
    expect(esExposicionVendible(permanente, "fecha-invalida")).toBe(false);
  });
});

describe("validaciones de compra", () => {
  it("valida fechas ISO reales", () => {
    expect(esFechaISOValida("2026-02-28")).toBe(true);
    expect(esFechaISOValida("2026-02-30")).toBe(false);
    expect(esFechaISOValida("2026-2-8")).toBe(false);
  });

  it("valida cantidad de visitantes entre 1 y 10", () => {
    expect(esCantidadEntradasValida(1)).toBe(true);
    expect(esCantidadEntradasValida(CANTIDAD_MAXIMA_ENTRADAS)).toBe(true);
    expect(esCantidadEntradasValida(0)).toBe(false);
    expect(esCantidadEntradasValida(11)).toBe(false);
    expect(esCantidadEntradasValida(1.5)).toBe(false);
  });

  it("exige nombres y apellidos obligatorios y de longitud máxima", () => {
    expect(validarVisitante({ names: "Ana", surnames: "Pérez" })).toBe(true);
    expect(validarVisitante({ names: "   ", surnames: "Pérez" })).toBe(false);
    expect(validarVisitante({ names: "Ana", surnames: "" })).toBe(false);
    expect(
      validarVisitante({ names: "a".repeat(101), surnames: "Pérez" }),
    ).toBe(false);
    expect(
      normalizarVisitante({ names: " Ana ", surnames: " Pérez " }),
    ).toEqual({ names: "Ana", surnames: "Pérez" });
  });

  it("validarExposicionVenta rechaza datos inconsistentes", () => {
    expect(() => validarExposicionVenta(temporal)).not.toThrow();
    expect(() => validarExposicionVenta(permanente)).not.toThrow();
    expect(() =>
      validarExposicionVenta({ ...temporal, endDate: temporal.startDate }),
    ).toThrow(/Fechas/);
    expect(() =>
      validarExposicionVenta({ ...permanente, ticketPrice: -1 }),
    ).toThrow(/Precio/);
  });
});
