import { describe, expect, it, vi } from "vitest";
import { FirmadorHmac } from "../adapters/firmador-hmac";
import { generarSerialBoletoConFirmador } from "./serial-boleto";
import {
  MENSAJE_BOLETO_NO_ENCONTRADO,
  aMetadatosBoleto,
} from "../domain/consulta-boleto";
import type { Boleto, ExposicionVenta } from "../domain/compra-entrada";
import type { TipoEntrada } from "../domain/precio-entrada";
import type { TourReserva } from "../domain/reserva-visita-guiada";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import { ServicioConsultarBoletosOperador } from "./servicio-consultar-boletos-operador";

const SECRETO = "secreto-de-prueba-operador";

const exposiciones: ExposicionVenta[] = [
  {
    id: 3,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 4,
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
];

const tiposEntrada: TipoEntrada[] = [
  { id: 1, tag: "General", discountPercentage: 0 },
  { id: 2, tag: "Estudiante", discountPercentage: 20 },
];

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

const boletoSinTour: Boleto = {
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

const boletoConTour: Boleto = {
  ...boletoSinTour,
  id: 9,
  exhibitionId: 4,
  ticketTypeId: 1,
  tourId: 20,
  names: "Luis",
  surnames: "Gómez",
  unitPrice: 10000,
  finalPrice: 10000,
  visitDate: "2026-04-12",
};

function crearDependencias(
  opciones: {
    boletos?: Boleto[];
    porId?: Boleto | null;
    tour?: TourReserva | null;
  } = {},
) {
  const lista = opciones.boletos ?? [boletoSinTour, boletoConTour];
  const consultaBoletos: BoletosConsulta = {
    obtenerPorId: vi.fn(async (id: number) =>
      opciones.porId !== undefined
        ? opciones.porId
        : (lista.find((boleto) => boleto.id === id) ?? null),
    ),
    buscar: vi.fn(async () => lista),
  };
  const consultaExposiciones: ConsultaExposiciones = {
    listarParaVenta: vi.fn(async () => exposiciones),
    obtenerParaCompra: vi.fn(async (id: number) =>
      exposiciones.find((exposicion) => exposicion.id === id) ?? null,
    ),
  };
  const tiposEntradaPort: TiposEntrada = {
    listar: vi.fn(async () => tiposEntrada),
    obtenerPorId: vi.fn(
      async (id: number) =>
        tiposEntrada.find((tipo) => tipo.id === id) ?? null,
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
    tiposEntrada: tiposEntradaPort,
    consultaTours,
    firmadorSerial,
    servicio: new ServicioConsultarBoletosOperador({
      consultaBoletos,
      consultaExposiciones,
      tiposEntrada: tiposEntradaPort,
      consultaTours,
      firmadorSerial,
    }),
  };
}

describe("listado de boletos del operador", () => {
  it("filtra con los criterios normalizados y enriquece con catálogo y tipos", async () => {
    const { servicio, consultaBoletos, consultaExposiciones, tiposEntrada } =
      crearDependencias();

    const resultado = await servicio.ejecutar({
      id: "9",
      nombre: "  Luis Gómez ",
      exposicion: "4",
      fecha: "2026-04-12",
      tipo: "1",
    });

    expect(consultaBoletos.buscar).toHaveBeenCalledWith({
      id: 9,
      nombre: "Luis Gómez",
      exhibitionId: 4,
      visitDate: "2026-04-12",
      ticketTypeId: 1,
    });
    expect(consultaExposiciones.listarParaVenta).toHaveBeenCalledTimes(1);
    expect(tiposEntrada.listar).toHaveBeenCalledTimes(1);
    expect(resultado).toHaveLength(2);
    expect(resultado[0]).toEqual({
      id: 9,
      names: "Luis",
      surnames: "Gómez",
      exhibition: { id: 4, title: "Colección permanente" },
      ticketType: { id: 1, tag: "General", discountPercentage: 0 },
      tourId: 20,
      unitPrice: 10000,
      finalPrice: 10000,
      visitDate: "2026-04-12",
      purchasedAt: "2026-04-01T15:30:00.000Z",
      incluyeVisitaGuiada: true,
    });
    expect(resultado[1]).toMatchObject({
      id: 7,
      exhibition: { id: 3, title: "Luz y materia" },
      ticketType: { id: 2, tag: "Estudiante", discountPercentage: 20 },
      incluyeVisitaGuiada: false,
    });
  });

  it("pasa filtros vacíos si los valores recibidos son inválidos o están en blanco", async () => {
    const { servicio, consultaBoletos } = crearDependencias();

    await servicio.ejecutar({
      id: "abc",
      nombre: "   ",
      exposicion: 0,
      fecha: "2026-02-30",
      tipo: " ",
    });

    expect(consultaBoletos.buscar).toHaveBeenCalledWith({});
  });

  it("admite cada filtro por separado", async () => {
    const { servicio, consultaBoletos } = crearDependencias();

    await servicio.ejecutar({ nombre: "  Ana  " });
    await servicio.ejecutar({ fecha: "2026-04-10" });
    await servicio.ejecutar({ exposicion: 3 });
    await servicio.ejecutar({ tipo: 2 });
    await servicio.ejecutar({ id: 7 });

    expect(consultaBoletos.buscar).toHaveBeenNthCalledWith(1, {
      nombre: "Ana",
    });
    expect(consultaBoletos.buscar).toHaveBeenNthCalledWith(2, {
      visitDate: "2026-04-10",
    });
    expect(consultaBoletos.buscar).toHaveBeenNthCalledWith(3, {
      exhibitionId: 3,
    });
    expect(consultaBoletos.buscar).toHaveBeenNthCalledWith(4, {
      ticketTypeId: 2,
    });
    expect(consultaBoletos.buscar).toHaveBeenNthCalledWith(5, { id: 7 });
  });

  it("usa etiquetas de respaldo si el catálogo o el tipo no están disponibles", async () => {
    const boletoHuerfano: Boleto = {
      ...boletoSinTour,
      exhibitionId: 99,
      ticketTypeId: 99,
    };
    const { servicio } = crearDependencias({ boletos: [boletoHuerfano] });

    const resultado = await servicio.ejecutar({});

    expect(resultado[0]).toMatchObject({
      exhibition: { id: 99, title: "Exposición no disponible" },
      ticketType: {
        id: 99,
        tag: "Tipo de entrada no disponible",
        discountPercentage: 0,
      },
    });
  });
});

describe("detalle de boleto del operador", () => {
  it("devuelve el detalle con serial y datos del tour cuando tiene tour_id", async () => {
    const { servicio, consultaTours, consultaBoletos } = crearDependencias({
      porId: boletoConTour,
      tour,
    });

    const detalle = await servicio.obtenerDetalle(9);

    expect(consultaBoletos.obtenerPorId).toHaveBeenCalledWith(9);
    expect(consultaTours.obtenerTourReserva).toHaveBeenCalledWith({
      tourId: 20,
      visitDate: "2026-04-12",
    });
    expect(detalle).toEqual({
      id: 9,
      serial: generarSerialBoletoConFirmador(
        aMetadatosBoleto(boletoConTour),
        new FirmadorHmac(() => SECRETO),
      ),
      names: "Luis",
      surnames: "Gómez",
      exhibition: { id: 4, title: "Colección permanente" },
      ticketType: { id: 1, tag: "General", discountPercentage: 0 },
      tourId: 20,
      unitPrice: 10000,
      finalPrice: 10000,
      visitDate: "2026-04-12",
      purchasedAt: "2026-04-01T15:30:00.000Z",
      incluyeVisitaGuiada: true,
      tour: {
        id: 20,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      },
    });
  });

  it("indica sin visita guiada cuando tour_id es nulo", async () => {
    const { servicio, consultaTours } = crearDependencias({
      porId: boletoSinTour,
    });

    const detalle = await servicio.obtenerDetalle(7);

    expect(consultaTours.obtenerTourReserva).not.toHaveBeenCalled();
    expect(detalle?.incluyeVisitaGuiada).toBe(false);
    expect(detalle?.tour).toBeNull();
  });

  it("devuelve null para id inválido o boleto inexistente", async () => {
    const { servicio, consultaBoletos } = crearDependencias({ porId: null });

    expect(await servicio.obtenerDetalle(0)).toBeNull();
    expect(await servicio.obtenerDetalle(-2)).toBeNull();
    expect(await servicio.obtenerDetalle(1.5)).toBeNull();
    expect(consultaBoletos.obtenerPorId).not.toHaveBeenCalled();

    expect(await servicio.obtenerDetalle(99)).toBeNull();
    expect(consultaBoletos.obtenerPorId).toHaveBeenCalledWith(99);
  });

  it("no expone datos cuando el boleto no existe", async () => {
    const { servicio } = crearDependencias({ porId: null });
    const detalle = await servicio.obtenerDetalle(7);
    expect(detalle).toBeNull();
    expect(MENSAJE_BOLETO_NO_ENCONTRADO).not.toMatch(/Ana|Pérez/);
  });
});
