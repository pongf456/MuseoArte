import { describe, expect, it } from "vitest";
import type { Boleto } from "./compra-entrada";
import {
  MENSAJE_BOLETO_NO_ENCONTRADO,
  aMetadatosBoleto,
  coincidenNombresVisitante,
  compararBoletosOperador,
  esConsultaVisitanteValida,
  hayFiltrosBoletosOperador,
  normalizarFiltrosBoletosOperador,
  normalizarTextoNombre,
} from "./consulta-boleto";

const boletoBase: Boleto = {
  id: 7,
  exhibitionId: 3,
  ticketTypeId: 2,
  tourId: null,
  names: "Ana",
  surnames: "Pérez",
  unitPrice: 25000,
  finalPrice: 20000,
  purchasedAt: new Date("2026-04-01T15:30:00.000Z"),
  visitDate: "2026-04-10",
};

describe("acreditación del visitante", () => {
  it("normaliza recorte, espacios internos y mayúsculas/minúsculas para comparar nombres", () => {
    expect(normalizarTextoNombre("  aNA  ")).toBe("ana");
    expect(normalizarTextoNombre("  ana   MARÍA  ")).toBe("ana maría");
    expect(
      coincidenNombresVisitante(boletoBase, {
        names: "  ana ",
        surnames: "PÉREZ ",
      }),
    ).toBe(true);
    expect(
      coincidenNombresVisitante(
        { ...boletoBase, names: "Ana María", surnames: "Pérez Gómez" },
        { names: " ana   MARÍA ", surnames: "pérez  gómez" },
      ),
    ).toBe(true);
  });

  it("rechaza cuando nombres o apellidos no coinciden", () => {
    expect(
      coincidenNombresVisitante(boletoBase, {
        names: "Luis",
        surnames: "Pérez",
      }),
    ).toBe(false);
    expect(
      coincidenNombresVisitante(boletoBase, {
        names: "Ana",
        surnames: "Gómez",
      }),
    ).toBe(false);
  });

  it("valida ID positivo y datos no vacíos del visitante", () => {
    expect(
      esConsultaVisitanteValida(7, { names: "Ana", surnames: "Pérez" }),
    ).toBe(true);
    expect(
      esConsultaVisitanteValida(0, { names: "Ana", surnames: "Pérez" }),
    ).toBe(false);
    expect(
      esConsultaVisitanteValida(7, { names: "   ", surnames: "Pérez" }),
    ).toBe(false);
    expect(
      esConsultaVisitanteValida(7, { names: "Ana", surnames: "" }),
    ).toBe(false);
  });

  it("expone un mensaje genérico sin revelar datos del boleto", () => {
    expect(MENSAJE_BOLETO_NO_ENCONTRADO).toMatch(/No encontramos un boleto/);
    expect(MENSAJE_BOLETO_NO_ENCONTRADO).not.toMatch(/Ana|Pérez|7/);
  });
});

describe("metadatos firmados a partir del boleto", () => {
  it("mapea todos los campos del boleto al formato del serial", () => {
    expect(aMetadatosBoleto({ ...boletoBase, tourId: 20 })).toEqual({
      id: 7,
      names: "Ana",
      surnames: "Pérez",
      exhibition_id: 3,
      ticket_type_id: 2,
      tour_id: 20,
      visit_date: "2026-04-10",
      purchased_at: new Date("2026-04-01T15:30:00.000Z"),
    });
  });
});

describe("filtros del operador", () => {
  it("normaliza los filtros crudos y recorta el nombre", () => {
    expect(
      normalizarFiltrosBoletosOperador({
        id: "7",
        nombre: "  Ana Pérez  ",
        exposicion: 3,
        fecha: "2026-04-10",
        tipo: "2",
      }),
    ).toEqual({
      id: 7,
      nombre: "Ana Pérez",
      exhibitionId: 3,
      visitDate: "2026-04-10",
      ticketTypeId: 2,
    });
  });

  it("ignora valores inválidos y deja los filtros vacíos", () => {
    expect(
      normalizarFiltrosBoletosOperador({
        id: "abc",
        nombre: "   ",
        exposicion: "0",
        fecha: "2026-02-30",
        tipo: "1.5",
      }),
    ).toEqual({});
    expect(
      normalizarFiltrosBoletosOperador({
        id: ["1", "2"],
        nombre: 5,
        exposicion: "-3",
        fecha: "10/04/2026",
        tipo: "texto",
      }),
    ).toEqual({});
    expect(normalizarFiltrosBoletosOperador()).toEqual({});
  });

  it("detecta si hay filtros activos", () => {
    expect(hayFiltrosBoletosOperador({})).toBe(false);
    expect(hayFiltrosBoletosOperador({ id: 7 })).toBe(true);
    expect(hayFiltrosBoletosOperador({ nombre: "Ana" })).toBe(true);
    expect(hayFiltrosBoletosOperador({ exhibitionId: 3 })).toBe(true);
    expect(hayFiltrosBoletosOperador({ visitDate: "2026-04-10" })).toBe(true);
    expect(hayFiltrosBoletosOperador({ ticketTypeId: 2 })).toBe(true);
  });

  it("ordena por fecha de visita descendente y luego por id descendente", () => {
    const boletos = [
      { id: 1, visitDate: "2026-04-10" },
      { id: 3, visitDate: "2026-04-12" },
      { id: 2, visitDate: "2026-04-12" },
    ];
    expect(boletos.sort(compararBoletosOperador).map((b) => b.id)).toEqual([
      3, 2, 1,
    ]);
  });
});
