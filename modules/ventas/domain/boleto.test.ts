import { describe, expect, it } from "vitest";
import {
  construirSerialBoleto,
  parsearSerialBoleto,
  serializarMetadatosBoleto,
  type MetadatosBoleto,
} from "./boleto";

const boletoBase: MetadatosBoleto = {
  id: 7,
  names: "Ana",
  surnames: "Pérez",
  exhibition_id: 2,
  ticket_type_id: 1,
  tour_id: null,
  visit_date: "2026-01-15",
  purchased_at: new Date("2026-01-01T12:00:00.000Z"),
};

describe("serializarMetadatosBoleto", () => {
  it("produce JSON canónico con orden fijo de campos y fechas normalizadas", () => {
    const resultado = serializarMetadatosBoleto(boletoBase);

    expect(resultado).toBe(
      '{"id":7,"names":"Ana","surnames":"Pérez","exhibition_id":2,"ticket_type_id":1,"tour_id":null,"visit_date":"2026-01-15","purchased_at":"2026-01-01T12:00:00.000Z"}',
    );
  });

  it("es determinista aunque purchased_at llegue como Date o como string ISO", () => {
    const conDate = serializarMetadatosBoleto(boletoBase);
    const conString = serializarMetadatosBoleto({
      ...boletoBase,
      purchased_at: "2026-01-01T12:00:00.000Z",
    });

    expect(conDate).toBe(conString);
  });

  it("incluye tour_id no nulo de forma estable", () => {
    const resultado = serializarMetadatosBoleto({ ...boletoBase, tour_id: 4 });

    expect(resultado).toContain('"tour_id":4,');
  });

  it("rechaza fechas inválidas", () => {
    expect(() =>
      serializarMetadatosBoleto({ ...boletoBase, purchased_at: "no-es-fecha" }),
    ).toThrow(/purchased_at/);
    expect(() =>
      serializarMetadatosBoleto({ ...boletoBase, visit_date: "15/01/2026" }),
    ).toThrow(/visit_date/);
  });
});

describe("serial del boleto", () => {
  it("construye y parsea el formato MA-{id}-{firma}", () => {
    const serial = construirSerialBoleto(12, "abc_DEF-123");

    expect(serial).toBe("MA-12-abc_DEF-123");
    expect(parsearSerialBoleto(serial)).toEqual({ id: 12, firma: "abc_DEF-123" });
  });

  it("devuelve null para formatos inválidos", () => {
    expect(parsearSerialBoleto("")).toBeNull();
    expect(parsearSerialBoleto("serial")).toBeNull();
    expect(parsearSerialBoleto("MA-abc-firma")).toBeNull();
    expect(parsearSerialBoleto("MA-1-")).toBeNull();
    expect(parsearSerialBoleto("XX-1-firma")).toBeNull();
  });
});
