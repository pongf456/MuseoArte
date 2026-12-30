import { describe, expect, it, vi } from "vitest";
import type { ExposicionVenta, NuevoBoleto, Boleto } from "../domain/compra-entrada";
import type { TipoEntrada } from "../domain/precio-entrada";
import {
  ErrorCupoInsuficiente,
  type TourReserva,
} from "../domain/reserva-visita-guiada";
import type { BoletosVisitaGuiada } from "../ports/out/boletos-visita-guiada";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { PasarelaPago } from "../ports/out/pasarela-pago";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import type { ComandoReservaVisitaGuiada } from "./dto";
import { ServicioReservaVisitaGuiada } from "./servicio-reserva-visita-guiada";

const exposicionTemporal: ExposicionVenta = {
  id: 3,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
};

const exposicionPermanente: ExposicionVenta = {
  id: 4,
  title: "Colección permanente",
  type: "permanent",
  startDate: null,
  endDate: null,
  ticketPrice: 0,
};

const tipos: TipoEntrada[] = [
  { id: 1, tag: "General", discountPercentage: 0 },
  { id: 2, tag: "Estudiante", discountPercentage: 20 },
];

function tourBase(overrides: Partial<TourReserva> = {}): TourReserva {
  return {
    id: 20,
    guideId: 4,
    guia: { id: 4, names: "Sofía", surnames: "Vargas" },
    horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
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

function comandoBase(
  overrides: Partial<ComandoReservaVisitaGuiada> = {},
): ComandoReservaVisitaGuiada {
  return {
    exhibitionId: 3,
    ticketTypeId: 2,
    tourId: 20,
    languageId: 2,
    visitDate: "2026-04-14",
    visitantes: [
      { names: "Ana", surnames: "Pérez" },
      { names: "Luis", surnames: "Gómez" },
    ],
    resultadoPagoForzado: "aprobado",
    ...overrides,
  };
}

function crearDependencias(
  opciones: {
    exposiciones?: ExposicionVenta[];
    tour?: TourReserva | null;
    guardarError?: Error;
    reembolsoRechazado?: boolean;
    pasarelaError?: Error;
    cupoInicial?: number;
  } = {},
) {
  const exposiciones = opciones.exposiciones ?? [
    exposicionTemporal,
    exposicionPermanente,
  ];
  const boletosGuardados: NuevoBoleto[] = [];
  const ocupadosPorTourFecha = new Map<string, number>();
  let siguienteId = 100;

  const consultaExposiciones: ConsultaExposiciones = {
    listarParaVenta: vi.fn(async () => exposiciones),
    obtenerParaCompra: vi.fn(
      async (id: number) =>
        exposiciones.find((exposicion) => exposicion.id === id) ?? null,
    ),
  };
  const tiposEntrada: TiposEntrada = {
    listar: vi.fn(async () => tipos),
    obtenerPorId: vi.fn(
      async (id: number) => tipos.find((tipo) => tipo.id === id) ?? null,
    ),
  };
  const tour = opciones.tour === undefined ? tourBase() : opciones.tour;
  const consultaTours: ConsultaToursReserva = {
    listarIdiomas: vi.fn(async () => [
      { id: 1, tag: "es" },
      { id: 2, tag: "en" },
    ]),
    listarToursDisponibles: vi.fn(async () => ({
      tours: tour ? [tour] : [],
      idiomas: [
        { id: 1, tag: "es" },
        { id: 2, tag: "en" },
      ],
    })),
    obtenerTourReserva: vi.fn(async () => tour),
  };

  const llave = (tourId: number, visitDate: string) => `${tourId}|${visitDate}`;
  if (opciones.cupoInicial !== undefined && tour) {
    ocupadosPorTourFecha.set(llave(tour.id, "2026-04-14"), opciones.cupoInicial);
  }

  const boletosVisitaGuiada: BoletosVisitaGuiada = {
    contarOcupadosPorTour: vi.fn(async (tourIds: number[], visitDate: string) => {
      const resultado: Record<number, number> = {};
      for (const tourId of tourIds) {
        resultado[tourId] = ocupadosPorTourFecha.get(llave(tourId, visitDate)) ?? 0;
      }
      return resultado;
    }),
    guardarVariosConCupo: vi.fn(
      async (nuevos: NuevoBoleto[], cupo): Promise<Boleto[]> => {
        if (opciones.guardarError) throw opciones.guardarError;
        const clave = llave(cupo.tourId, cupo.visitDate);
        const ocupados = ocupadosPorTourFecha.get(clave) ?? 0;
        if (ocupados + nuevos.length > cupo.maxCapacity) {
          throw new ErrorCupoInsuficiente(cupo.maxCapacity - ocupados);
        }
        ocupadosPorTourFecha.set(clave, ocupados + nuevos.length);
        boletosGuardados.push(...nuevos);
        return nuevos.map((nuevo) => ({ ...nuevo, id: siguienteId++ }));
      },
    ),
  };

  const cobrar = vi.fn<PasarelaPago["cobrar"]>(async (solicitud) => {
    if (opciones.pasarelaError) throw opciones.pasarelaError;
    if (solicitud.resultadoForzado === "rechazado") {
      return {
        estado: "rejected",
        motivo: "Pago rechazado por el simulador",
        codigo: "forzado",
      };
    }
    return {
      estado: "approved",
      idTransaccion: "sim-test-1",
      monto: solicitud.monto,
    };
  });
  const reembolsar = vi.fn<PasarelaPago["reembolsar"]>(async (solicitud) => {
    if (opciones.reembolsoRechazado) {
      return { estado: "rejected", motivo: "No se pudo reembolsar" };
    }
    return {
      estado: "refunded",
      idTransaccion: solicitud.idTransaccion,
      monto: solicitud.monto,
    };
  });
  const pasarelaPago: PasarelaPago = { cobrar, reembolsar };

  const firmadorSerial: FirmadorSerial = {
    firmar: (contenido: string) => `firma-${contenido.length}`,
    verificar: () => true,
  };

  const servicio = new ServicioReservaVisitaGuiada({
    consultaExposiciones,
    tiposEntrada,
    consultaTours,
    boletosVisitaGuiada,
    pasarelaPago,
    firmadorSerial,
    ahora: () => new Date("2026-04-01T15:30:00.000Z"),
  });

  return {
    servicio,
    boletosVisitaGuiada,
    boletosGuardados,
    consultaExposiciones,
    consultaTours,
    cobrar,
    reembolsar,
    pasarelaPago,
    ocupadosPorTourFecha,
  };
}

describe("ServicioReservaVisitaGuiada", () => {
  it("emite N boletos con tour, fecha y precios descontados y datos del tour", async () => {
    const { servicio, boletosGuardados, boletosVisitaGuiada, cobrar, reembolsar } =
      crearDependencias();

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado.estado).toBe("confirmada");
    if (resultado.estado !== "confirmada") return;
    expect(resultado.total).toBe(40000);
    expect(resultado.pago).toEqual({
      idTransaccion: "sim-test-1",
      monto: 40000,
    });
    expect(resultado.tour).toEqual({
      id: 20,
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
      idioma: { id: 2, tag: "en" },
    });
    expect(resultado.boletos).toHaveLength(2);
    expect(resultado.boletos.every((boleto) => boleto.tourId === 20)).toBe(true);
    expect(resultado.boletos[0].serial).toMatch(/^MA-100-/);
    expect(resultado.boletos[0].serial).not.toBe(resultado.boletos[1].serial);

    expect(boletosGuardados).toHaveLength(2);
    for (const boleto of boletosGuardados) {
      expect(boleto.tourId).toBe(20);
      expect(boleto.exhibitionId).toBe(3);
      expect(boleto.ticketTypeId).toBe(2);
      expect(boleto.visitDate).toBe("2026-04-14");
      expect(boleto.unitPrice).toBe(25000);
      expect(boleto.finalPrice).toBe(20000);
    }
    expect(boletosGuardados.map((boleto) => boleto.names)).toEqual(["Ana", "Luis"]);
    expect(boletosVisitaGuiada.guardarVariosConCupo).toHaveBeenCalledWith(
      expect.any(Array),
      { tourId: 20, visitDate: "2026-04-14", maxCapacity: 10 },
    );
    expect(cobrar).toHaveBeenCalledWith({
      monto: 40000,
      resultadoForzado: "aprobado",
    });
    expect(reembolsar).not.toHaveBeenCalled();
  });

  it("rechaza tour con horario de día distinto a la fecha sin cobrar", async () => {
    const { servicio, boletosVisitaGuiada, cobrar } = crearDependencias({
      tour: tourBase({
        horario: { id: 7, day: 3, startTime: "09:00", endTime: "11:00" },
      }),
    });

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado).toEqual({
      estado: "rechazada",
      codigo: "horario_no_coincide",
      motivo: expect.stringMatching(/día/i),
    });
    expect(cobrar).not.toHaveBeenCalled();
    expect(boletosVisitaGuiada.guardarVariosConCupo).not.toHaveBeenCalled();
  });

  it("rechaza idioma que el guía no domina", async () => {
    const { servicio, boletosVisitaGuiada, cobrar } = crearDependencias({
      tour: tourBase({ idiomas: [{ id: 1, tag: "es" }] }),
    });

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado).toEqual({
      estado: "rechazada",
      codigo: "idioma_no_disponible",
      motivo: expect.stringMatching(/idioma/i),
    });
    expect(cobrar).not.toHaveBeenCalled();
    expect(boletosVisitaGuiada.guardarVariosConCupo).not.toHaveBeenCalled();
  });

  it("rechaza cupo lleno o cantidad mayor al cupo restante sin cobrar", async () => {
    const lleno = crearDependencias({
      tour: tourBase({ cupoOcupado: 10, cupoRestante: 0 }),
    });
    const resultadoLleno = await lleno.servicio.ejecutar(comandoBase());
    expect(resultadoLleno.estado).toBe("rechazada");
    if (resultadoLleno.estado === "rechazada") {
      expect(resultadoLleno.codigo).toBe("cupo_insuficiente");
    }
    expect(lleno.cobrar).not.toHaveBeenCalled();

    const limitado = crearDependencias({
      tour: tourBase({ cupoOcupado: 8, cupoRestante: 2 }),
    });
    const resultado = await limitado.servicio.ejecutar(
      comandoBase({
        visitantes: [
          { names: "Ana", surnames: "Pérez" },
          { names: "Luis", surnames: "Gómez" },
          { names: "Marta", surnames: "Díaz" },
        ],
      }),
    );
    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado === "rechazada") {
      expect(resultado.codigo).toBe("cupo_insuficiente");
      expect(resultado.motivo).toMatch(/Solo quedan 2 cupos/);
    }
    expect(limitado.cobrar).not.toHaveBeenCalled();
    expect(limitado.boletosGuardados).toHaveLength(0);
  });

  it("pago rechazado no crea boletos ni incrementa la ocupación", async () => {
    const { servicio, boletosGuardados, cobrar, reembolsar, ocupadosPorTourFecha } =
      crearDependencias({ cupoInicial: 8 });

    const resultado = await servicio.ejecutar(
      comandoBase({ resultadoPagoForzado: "rechazado" }),
    );

    expect(resultado).toEqual({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: expect.stringMatching(/pago fue rechazado/i),
    });
    expect(cobrar).toHaveBeenCalledTimes(1);
    expect(reembolsar).not.toHaveBeenCalled();
    expect(boletosGuardados).toHaveLength(0);
    expect(ocupadosPorTourFecha.get("20|2026-04-14")).toBe(8);
  });

  it("fallo de persistencia tras cobro aprobado reembolsa y no emite boletos", async () => {
    const errorOculto = new Error("DATABASE_URL faltante");
    const { servicio, cobrar, reembolsar, boletosGuardados } =
      crearDependencias({ guardarError: errorOculto });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const resultado = await servicio.ejecutar(comandoBase());

    expect(cobrar).toHaveBeenCalledTimes(1);
    expect(reembolsar).toHaveBeenCalledWith({
      idTransaccion: "sim-test-1",
      monto: 40000,
    });
    expect(resultado.estado).toBe("error_persistencia");
    if (resultado.estado === "error_persistencia") {
      expect(resultado.reembolsado).toBe(true);
      expect(resultado.motivo).not.toContain("DATABASE_URL");
    }
    expect(boletosGuardados).toHaveLength(0);
    consoleSpy.mockRestore();
  });

  it("conflicto de cupo al persistir reembolsa y rechaza sin boletos parciales", async () => {
    const { servicio, reembolsar, boletosGuardados } = crearDependencias({
      guardarError: new ErrorCupoInsuficiente(1),
    });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const resultado = await servicio.ejecutar(comandoBase());

    expect(reembolsar).toHaveBeenCalledTimes(1);
    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado === "rechazada") {
      expect(resultado.codigo).toBe("cupo_insuficiente");
      expect(resultado.motivo).toMatch(/reembolsado/i);
    }
    expect(boletosGuardados).toHaveLength(0);
    consoleSpy.mockRestore();
  });

  it("rechaza exposición no vendible para la fecha", async () => {
    const { servicio, cobrar } = crearDependencias();
    const resultado = await servicio.ejecutar(
      comandoBase({
        visitDate: "2026-07-15",
      }),
    );
    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado === "rechazada") {
      expect(resultado.codigo).toBe("exposicion_no_disponible");
    }
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("rechaza tipo de entrada inexistente y visitantes inválidos", async () => {
    const { servicio, cobrar, boletosVisitaGuiada } = crearDependencias();

    const sinTipo = await servicio.ejecutar(comandoBase({ ticketTypeId: 99 }));
    expect(sinTipo).toEqual({
      estado: "rechazada",
      codigo: "validacion",
      motivo: "El tipo de entrada seleccionado no existe.",
    });

    const sinNombres = await servicio.ejecutar(
      comandoBase({ visitantes: [{ names: " ", surnames: "Pérez" }] }),
    );
    expect(sinNombres.estado).toBe("rechazada");
    if (sinNombres.estado === "rechazada") {
      expect(sinNombres.codigo).toBe("validacion");
    }

    const demasiados = await servicio.ejecutar(
      comandoBase({
        visitantes: Array.from({ length: 11 }, () => ({
          names: "Ana",
          surnames: "Pérez",
        })),
      }),
    );
    expect(demasiados.estado).toBe("rechazada");
    expect(cobrar).not.toHaveBeenCalled();
    expect(boletosVisitaGuiada.guardarVariosConCupo).not.toHaveBeenCalled();
  });

  it("rechaza tour inexistente", async () => {
    const { servicio, cobrar } = crearDependencias({ tour: null });
    const resultado = await servicio.ejecutar(comandoBase());
    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado === "rechazada") {
      expect(resultado.codigo).toBe("tour_no_disponible");
    }
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("impide sobreventa cuando dos reservas compiten por el último cupo", async () => {
    const { servicio, boletosGuardados, reembolsar, ocupadosPorTourFecha } =
      crearDependencias({
        tour: tourBase({ maxCapacity: 2, cupoOcupado: 0, cupoRestante: 2 }),
        cupoInicial: 0,
      });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const [primera, segunda] = await Promise.all([
      servicio.ejecutar(comandoBase()),
      servicio.ejecutar(comandoBase()),
    ]);

    const estados = [primera.estado, segunda.estado].sort();
    expect(estados).toEqual(["confirmada", "rechazada"]);
    const rechazada = primera.estado === "rechazada" ? primera : segunda;
    if (rechazada.estado === "rechazada") {
      expect(rechazada.codigo).toBe("cupo_insuficiente");
    }
    expect(boletosGuardados).toHaveLength(2);
    expect(ocupadosPorTourFecha.get("20|2026-04-14")).toBe(2);
    expect(reembolsar).toHaveBeenCalledTimes(1);
    consoleSpy.mockRestore();
  });
});
