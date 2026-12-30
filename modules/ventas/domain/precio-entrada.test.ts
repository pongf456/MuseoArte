import { describe, expect, it } from "vitest";
import {
  calcularPrecioEntrada,
  esTipoEntradaValido,
  redondearImporte,
} from "./precio-entrada";

describe("calcularPrecioEntrada", () => {
  it("aplica descuento 0 % y conserva el precio unitario", () => {
    expect(calcularPrecioEntrada(25000, 0)).toEqual({
      unitario: 25000,
      descuentoPorcentaje: 0,
      descuento: 0,
      final: 25000,
    });
  });

  it("aplica descuento 100 % y deja el precio final en 0", () => {
    expect(calcularPrecioEntrada(25000, 100)).toEqual({
      unitario: 25000,
      descuentoPorcentaje: 100,
      descuento: 25000,
      final: 0,
    });
  });

  it("redondea a 2 decimales y mantiene 0 <= final <= unitario", () => {
    const resultado = calcularPrecioEntrada(333.33, 15);
    expect(resultado.final).toBe(283.33);
    expect(resultado.descuento).toBe(50);
    expect(resultado.final).toBeGreaterThanOrEqual(0);
    expect(resultado.final).toBeLessThanOrEqual(resultado.unitario);

    const centavos = calcularPrecioEntrada(19999.99, 33.33);
    expect(centavos.final).toBe(13333.99);
    expect(centavos.final).toBeGreaterThanOrEqual(0);
    expect(centavos.final).toBeLessThanOrEqual(centavos.unitario);
  });

  it("rechaza precio base negativo o descuento fuera de rango", () => {
    expect(() => calcularPrecioEntrada(-1, 0)).toThrow(/precio unitario/);
    expect(() => calcularPrecioEntrada(Number.NaN, 0)).toThrow(/precio unitario/);
    expect(() => calcularPrecioEntrada(100, -1)).toThrow(/descuento/);
    expect(() => calcularPrecioEntrada(100, 101)).toThrow(/descuento/);
  });

  it("valida el tipo de entrada según la tabla ticket_types", () => {
    expect(esTipoEntradaValido({ id: 1, tag: "General", discountPercentage: 0 })).toBe(true);
    expect(esTipoEntradaValido({ id: 1, tag: "General", discountPercentage: 100 })).toBe(true);
    expect(esTipoEntradaValido({ id: 0, tag: "General", discountPercentage: 0 })).toBe(false);
    expect(esTipoEntradaValido({ id: 1, tag: "  ", discountPercentage: 0 })).toBe(false);
    expect(esTipoEntradaValido({ id: 1, tag: "General", discountPercentage: 101 })).toBe(false);
  });

  it("redondea importes a dos decimales", () => {
    expect(redondearImporte(10.005)).toBe(10.01);
    expect(redondearImporte(20000.0000001)).toBe(20000);
  });
});
