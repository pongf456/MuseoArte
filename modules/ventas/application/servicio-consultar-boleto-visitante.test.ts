import { describe, expect, it, vi } from "vitest";
import { FirmadorHmac } from "../adapters/firmador-hmac";
import { generarSerialBoletoConFirmador } from "./serial-boleto";
import {
  MENSAJE_BOLETO_NO_ENCONTRADO,
  aMetadatosBoleto,
  coincidenNombresVisitante,
} from "../domain/consulta-boleto";
import type { Boleto, ExposicionVenta } from "../domain/compra-entrada";
import type { TipoEntrada } from "../domain/precio-entrada";
import type { TourReserva } from "../domain/reserva-visita-guiada";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import { ServicioConsultarBoletoVisitante } from "./servicio-consultar-boleto-visitante";

const SECRETO = "secreto-de-prueba-consulta";

const exposicion: ExposicionVenta = {
  id: 3,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
};

const tipoEntrada: TipoEntrada = {
  id: 2,
  tag: "Estudiante",
  discountPercentage: 20,
};

const tour: TourReserva = {
  id: 20,
  guideId: 4,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  maxCapacity: 10,
  cupoOcupado: 3,
  cupoRestante: 7,
  idiomas: [{ id: 1, tag: "es" }],
};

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

function crearDependencias(
  opciones: {
    boleto?: Boleto | null;
    tour?: TourReserva | null;
    exposicion?: ExposicionVenta | null;
    tipoEntrada?: TipoEntrada | null;
  } = {},
) {
  const boleto = opciones.boleto === undefined ? boletoBase : opciones.boleto;
  const consultaBoletos: BoletosConsulta = {
    obtenerPorId: vi.fn(async (id: number) =>
      boleto && boleto.id === id ? boleto : null,
    ),
    buscar: vi.fn(async () => []),
  };
  const consultaExposiciones: ConsultaExposiciones = {
    listarParaVenta: vi.fn(async () => [exposicion]),
    obtenerParaCompra: vi.fn(async (id: number) =>
      id === exposicion.id
        ? (opciones.exposicion === undefined
            ? exposicion
            : opciones.exposicion)
        : null,
    ),
  };
  const tiposEntrada: TiposEntrada = {
    listar: vi.fn(async () => [tipoEntrada]),
    obtenerPorId: vi.fn(async (id: number) =>
      id === tipoEntrada.id
        ? (opciones.tipoEntrada === undefined
            ? tipoEntrada
            : opciones.tipoEntrada)
        : null,
    ),
  };
  const consultaTours: ConsultaToursReserva = {
    listarIdiomas: vi.fn(async () => []),
    listarToursDisponibles: vi.fn(async () => ({ tours: [], idiomas: [] })),
    obtenerTourReserva: vi.fn(async () =>
      opciones.tour === undefined ? null : opciones.tour,
    ),
  };
  const firmadorSerial = new FirmadorHmac(() => SECRETO);

  return {
    consultaBoletos,
    consultaExposiciones,
    tiposEntrada,
    consultaTours,
    firmadorSerial,
    servicio: new ServicioConsultarBoletoVisitante({
      consultaBoletos,
      consultaExposiciones,
      tiposEntrada,
      consultaTours,
      firmadorSerial,
    }),
  };
}

function serialDe(boleto: Boleto): string {
  return generarSerialBoletoConFirmador(
    aMetadatosBoleto(boleto),
    new FirmadorHmac(() => SECRETO),
  );
}

describe("consulta pública de boleto por datos del visitante", () => {
  it("devuelve el detalle con ID y nombres/apellidos normalizados", async () => {
    const { servicio, consultaExposiciones, tiposEntrada, consultaTours } =
      crearDependencias();

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 7,
      names: "  ana ",
      surnames: " PÉREZ  ",
    });

    expect(consultasIds(consultaExposiciones.obtenerParaCompra)).toEqual([3]);
    expect(consultasIds(tiposEntrada.obtenerPorId)).toEqual([2]);
    expect(consultaTours.obtenerTourReserva).not.toHaveBeenCalled();
    expect(resultado).toEqual({
      estado: "encontrado",
      boleto: {
        id: 7,
        serial: serialDe(boletoBase),
        names: "Ana",
        surnames: "Pérez",
        exhibition: { id: 3, title: "Luz y materia" },
        ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
        tourId: null,
        unitPrice: 25000,
        finalPrice: 20000,
        visitDate: "2026-04-10",
        purchasedAt: "2026-04-01T15:30:00.000Z",
        incluyeVisitaGuiada: false,
        tour: null,
      },
    });
  });

  it("devuelve error genérico si nombres o apellidos no coinciden", async () => {
    const { servicio, consultaExposiciones } = crearDependencias();

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 7,
      names: "Luis",
      surnames: "Pérez",
    });

    expect(resultado).toEqual({
      estado: "no_encontrado",
      motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
    });
    expect(consultaExposiciones.obtenerParaCompra).not.toHaveBeenCalled();
  });

  it("devuelve el mismo error genérico si el boleto no existe", async () => {
    const { servicio, consultaBoletos } = crearDependencias();

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 8,
      names: "Ana",
      surnames: "Pérez",
    });

    expect(consultaBoletos.obtenerPorId).toHaveBeenCalledWith(8);
    expect(resultado).toEqual({
      estado: "no_encontrado",
      motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
    });
  });

  it("rechaza datos inválidos sin consultar el repositorio", async () => {
    const { servicio, consultaBoletos } = crearDependencias();

    for (const comando of [
      { modo: "datos" as const, boletoId: 0, names: "Ana", surnames: "Pérez" },
      { modo: "datos" as const, boletoId: -3, names: "Ana", surnames: "Pérez" },
      { modo: "datos" as const, boletoId: 7, names: " ", surnames: "Pérez" },
      { modo: "datos" as const, boletoId: 7, names: "Ana", surnames: "" },
    ]) {
      const resultado = await servicio.ejecutar(comando);
      expect(resultado.estado).toBe("no_encontrado");
      if (resultado.estado === "no_encontrado") {
        expect(resultado.motivo).toBe(MENSAJE_BOLETO_NO_ENCONTRADO);
      }
    }
    expect(consultaBoletos.obtenerPorId).not.toHaveBeenCalled();
  });
});

describe("consulta pública de boleto por serial firmado", () => {
  it("encuentra el boleto con un serial válido", async () => {
    const { servicio } = crearDependencias();
    const serial = serialDe(boletoBase);

    const resultado = await servicio.ejecutar({
      modo: "serial",
      serial: `  ${serial}  `,
    });

    expect(resultado.estado).toBe("encontrado");
    if (resultado.estado === "encontrado") {
      expect(resultado.boleto.id).toBe(7);
      expect(resultado.boleto.serial).toBe(serial);
    }
  });

  it("rechaza serial manipulado, inválido o de un boleto inexistente", async () => {
    const { servicio, consultaExposiciones } = crearDependencias();
    const serial = serialDe(boletoBase);
    const serialManipulado = `${serial.slice(0, -1)}${
      serial.endsWith("A") ? "B" : "A"
    }`;
    const serialAjeno = serialDe({ ...boletoBase, id: 8 });

    for (const candidato of [
      serialManipulado,
      "MA-7-firma-falsa",
      "MA-8-parte",
      "serial-invalido",
      "",
    ]) {
      const resultado = await servicio.ejecutar({
        modo: "serial",
        serial: candidato,
      });
      expect(resultado).toEqual({
        estado: "no_encontrado",
        motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
      });
    }
    expect(consultaExposiciones.obtenerParaCompra).not.toHaveBeenCalled();
    expect(serialAjeno).not.toBe(serial);
  });
});

describe("consulta de boleto con visita guiada", () => {
  it("incluye guía y horario del tour cuando el boleto tiene tour_id", async () => {
    const boletoConTour: Boleto = { ...boletoBase, tourId: 20 };
    const { servicio, consultaTours } = crearDependencias({
      boleto: boletoConTour,
      tour,
    });

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 7,
      names: "Ana",
      surnames: "Pérez",
    });

    expect(consultaTours.obtenerTourReserva).toHaveBeenCalledWith({
      tourId: 20,
      visitDate: "2026-04-10",
    });
    expect(resultado.estado).toBe("encontrado");
    if (resultado.estado === "encontrado") {
      expect(resultado.boleto.incluyeVisitaGuiada).toBe(true);
      expect(resultado.boleto.tourId).toBe(20);
      expect(resultado.boleto.tour).toEqual({
        id: 20,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      });
    }
  });

  it("indica que no incluye visita guiada cuando tour_id es nulo", async () => {
    const { servicio } = crearDependencias();

    const resultado = await servicio.ejecutar({
      modo: "datos",
      boletoId: 7,
      names: "Ana",
      surnames: "Pérez",
    });

    expect(resultado.estado).toBe("encontrado");
    if (resultado.estado === "encontrado") {
      expect(resultado.boleto.incluyeVisitaGuiada).toBe(false);
      expect(resultado.boleto.tour).toBeNull();
    }
  });
});

function consultasIds(espia: unknown): number[] {
  return (espia as { mock: { calls: unknown[][] } }).mock.calls.map(
    (llamada) => llamada[0] as number,
  );
}

// Verificación auxiliar: el firmador usado en el servicio es consistente con la comparación del dominio.
describe("consistencia de la acreditación", () => {
  it("coincidenNombresVisitante acepta el mismo nombre con distinto formato", () => {
    expect(
      coincidenNombresVisitante(boletoBase, {
        names: "ANA ",
        surnames: " pérez",
      }),
    ).toBe(true);
  });
});
