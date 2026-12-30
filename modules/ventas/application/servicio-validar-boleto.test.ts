import { describe, expect, it, vi } from "vitest";
import { FirmadorHmac } from "../adapters/firmador-hmac";
import { aMetadatosBoleto, type Boleto } from "../domain";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import { generarSerialBoletoConFirmador } from "./serial-boleto";
import {
  ServicioValidarBoleto,
  type DependenciasServicioValidarBoleto,
} from "./servicio-validar-boleto";

const SECRETO = "secreto-prueba-validacion";

const boletoConTour: Boleto = {
  id: 15,
  exhibitionId: 3,
  ticketTypeId: 2,
  tourId: 20,
  names: "Ana María",
  surnames: "Pérez Gómez",
  unitPrice: 25000,
  finalPrice: 20000,
  purchasedAt: new Date("2026-04-01T15:30:00.000Z"),
  visitDate: "2026-04-14",
};

const boletoSinTour: Boleto = {
  ...boletoConTour,
  id: 16,
  tourId: null,
  names: "Luis",
  surnames: "Gómez",
};

function crearDependencias(
  boletos: Boleto[] = [boletoConTour],
): DependenciasServicioValidarBoleto {
  const firmadorSerial = new FirmadorHmac(() => SECRETO);
  const consultaBoletos: BoletosConsulta = {
    obtenerPorId: vi.fn(async (id: number) =>
      boletos.find((boleto) => boleto.id === id) ?? null,
    ),
    buscar: vi.fn(async () => boletos),
  };
  const consultaExposiciones: ConsultaExposiciones = {
    listarParaVenta: vi.fn(async () => []),
    obtenerParaCompra: vi.fn(async (id: number) =>
      id === 3
        ? {
            id: 3,
            title: "Luz y materia",
            type: "temporary" as const,
            startDate: "2026-03-15",
            endDate: "2026-06-30",
            ticketPrice: 25000,
          }
        : null,
    ),
  };
  const tiposEntrada: TiposEntrada = {
    listar: vi.fn(async () => []),
    obtenerPorId: vi.fn(async (id: number) =>
      id === 2 ? { id: 2, tag: "Estudiante", discountPercentage: 20 } : null,
    ),
  };
  const consultaTours: ConsultaToursReserva = {
    listarIdiomas: vi.fn(async () => []),
    listarToursDisponibles: vi.fn(async () => ({ tours: [], idiomas: [] })),
    obtenerTourReserva: vi.fn(async ({ tourId, visitDate }) =>
      tourId === 20 && visitDate === "2026-04-14"
        ? {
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
            cupoOcupado: 2,
            cupoRestante: 8,
            idiomas: [{ id: 1, tag: "es" }],
          }
        : null,
    ),
  };
  return {
    consultaBoletos,
    consultaExposiciones,
    tiposEntrada,
    consultaTours,
    firmadorSerial,
  };
}

function serialDe(boleto: Boleto): string {
  return generarSerialBoletoConFirmador(
    aMetadatosBoleto(boleto),
    new FirmadorHmac(() => SECRETO),
  );
}

function alterarUltimoCaracter(texto: string): string {
  const ultimo = texto.at(-1);
  return texto.slice(0, -1) + (ultimo === "A" ? "B" : "A");
}

describe("validación de boleto", () => {
  it("valida por QR un serial firmado y devuelve datos principales y del tour", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());
    const serial = serialDe(boletoConTour);

    const resultado = await servicio.ejecutar({ modo: "serial", serial });

    expect(resultado).toEqual({
      estado: "valido",
      boleto: {
        id: 15,
        names: "Ana María",
        surnames: "Pérez Gómez",
        exhibition: { id: 3, title: "Luz y materia" },
        ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
        visitDate: "2026-04-14",
        tour: {
          id: 20,
          guia: { id: 4, names: "Sofía", surnames: "Vargas" },
          horario: {
            id: 7,
            day: 2,
            startTime: "09:00",
            endTime: "11:00",
          },
        },
        serial,
      },
    });
  });

  it("rechaza por QR un serial con firma alterada", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());
    const serial = alterarUltimoCaracter(serialDe(boletoConTour));

    await expect(
      servicio.ejecutar({ modo: "serial", serial }),
    ).resolves.toEqual({ estado: "invalido" });
  });

  it("rechaza por QR un serial con identificador alterado o inexistente", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());
    const serial = serialDe(boletoConTour).replace("MA-15-", "MA-99-");

    await expect(
      servicio.ejecutar({ modo: "serial", serial }),
    ).resolves.toEqual({ estado: "invalido" });
  });

  it("rechaza por QR un serial con formato inválido", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());

    for (const serial of ["", "no-es-serial", "MA-abc-firma", "MA-15-"]) {
      await expect(
        servicio.ejecutar({ modo: "serial", serial }),
      ).resolves.toEqual({ estado: "invalido" });
    }
  });

  it("valida manualmente normalizando mayúsculas y espacios internos", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 15,
      names: "  ana   MARÍA ",
      surnames: " pérez   GÓMEZ  ",
    });

    expect(resultado.estado).toBe("valido");
    if (resultado.estado !== "valido") return;
    expect(resultado.boleto.names).toBe("Ana María");
    expect(resultado.boleto.surnames).toBe("Pérez Gómez");
    expect(resultado.boleto.serial).toBeNull();
  });

  it("rechaza manualmente si nombres o apellidos no coinciden sin exponer datos", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());

    const nombresIncorrectos = await servicio.ejecutar({
      modo: "datos",
      boletoId: 15,
      names: "Luis",
      surnames: "Pérez Gómez",
    });
    const apellidosIncorrectos = await servicio.ejecutar({
      modo: "datos",
      boletoId: 15,
      names: "Ana María",
      surnames: "Gómez",
    });

    expect(nombresIncorrectos).toEqual({ estado: "invalido" });
    expect(apellidosIncorrectos).toEqual({ estado: "invalido" });
    expect(JSON.stringify(nombresIncorrectos)).not.toContain("Ana María");
    expect(JSON.stringify(apellidosIncorrectos)).not.toContain("Pérez");
  });

  it("rechaza manualmente un ID inexistente o inválido", async () => {
    const servicio = new ServicioValidarBoleto(crearDependencias());

    await expect(
      servicio.ejecutar({
        modo: "datos",
        boletoId: 999,
        names: "Ana María",
        surnames: "Pérez Gómez",
      }),
    ).resolves.toEqual({ estado: "invalido" });
    await expect(
      servicio.ejecutar({
        modo: "datos",
        boletoId: 0,
        names: "Ana María",
        surnames: "Pérez Gómez",
      }),
    ).resolves.toEqual({ estado: "invalido" });
  });

  it("valida un boleto sin tour con datos de exposición y tipo de entrada", async () => {
    const servicio = new ServicioValidarBoleto(
      crearDependencias([boletoConTour, boletoSinTour]),
    );

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 16,
      names: "Luis",
      surnames: "Gómez",
    });

    expect(resultado).toMatchObject({
      estado: "valido",
      boleto: {
        id: 16,
        names: "Luis",
        surnames: "Gómez",
        visitDate: "2026-04-14",
        tour: null,
        serial: null,
      },
    });
  });
});
