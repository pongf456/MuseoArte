import { describe, expect, it, vi } from "vitest";
import { FirmadorHmac } from "../adapters/firmador-hmac";
import type {
  Boleto,
  ExposicionVenta,
  NuevoBoleto,
} from "../domain/compra-entrada";
import type { TipoEntrada } from "../domain/precio-entrada";
import type { Boletos } from "../ports/out/boletos";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { PasarelaPago } from "../ports/out/pasarela-pago";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import type { ComandoCompraEntrada } from "./dto";
import { ServicioCompraEntrada } from "./servicio-compra-entrada";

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
  { id: 3, tag: "Cortesía", discountPercentage: 100 },
];

function comandoBase(
  overrides: Partial<ComandoCompraEntrada> = {},
): ComandoCompraEntrada {
  return {
    exhibitionId: 3,
    ticketTypeId: 2,
    visitDate: "2026-04-10",
    visitantes: [
      { names: "Ana", surnames: "Pérez" },
      { names: "Luis", surnames: "Gómez" },
    ],
    resultadoPagoForzado: "aprobado",
    ...overrides,
  };
}

function crearDependencias(opciones: {
  exposiciones?: ExposicionVenta[];
  guardarError?: Error;
  reembolsoRechazado?: boolean;
  pasarelaError?: Error;
} = {}) {
  const exposiciones = opciones.exposiciones ?? [
    exposicionTemporal,
    exposicionPermanente,
  ];
  const boletosGuardados: NuevoBoleto[] = [];
  let siguienteId = 100;

  const consultaExposiciones: ConsultaExposiciones = {
    listarParaVenta: vi.fn(async () => exposiciones),
    obtenerParaCompra: vi.fn(async (id: number) =>
      exposiciones.find((exposicion) => exposicion.id === id) ?? null,
    ),
  };

  const tiposEntrada: TiposEntrada = {
    listar: vi.fn(async () => tipos),
    obtenerPorId: vi.fn(
      async (id: number) => tipos.find((tipo) => tipo.id === id) ?? null,
    ),
  };

  const boletos: Boletos = {
    guardarVarios: vi.fn(async (nuevos: NuevoBoleto[]): Promise<Boleto[]> => {
      if (opciones.guardarError) throw opciones.guardarError;
      boletosGuardados.push(...nuevos);
      return nuevos.map((nuevo) => ({ ...nuevo, id: siguienteId++ }));
    }),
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

  const servicio = new ServicioCompraEntrada({
    consultaExposiciones,
    tiposEntrada,
    boletos,
    pasarelaPago,
    firmadorSerial: new FirmadorHmac(() => "secreto-de-prueba"),
    ahora: () => new Date("2026-04-01T15:30:00.000Z"),
  });

  return {
    servicio,
    consultaExposiciones,
    tiposEntrada,
    boletos,
    cobrar,
    reembolsar,
    boletosGuardados,
  };
}

describe("ServicioCompraEntrada", () => {
  it("emite un boleto por visitante con precios, tour nulo y fecha correctos", async () => {
    const { servicio, boletosGuardados, cobrar } = crearDependencias();

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado.estado).toBe("confirmada");
    if (resultado.estado !== "confirmada") return;

    expect(boletosGuardados).toHaveLength(2);
    expect(boletosGuardados.every((boleto) => boleto.tourId === null)).toBe(true);
    expect(boletosGuardados.map((boleto) => boleto.names)).toEqual(["Ana", "Luis"]);
    expect(boletosGuardados.map((boleto) => boleto.surnames)).toEqual([
      "Pérez",
      "Gómez",
    ]);
    expect(
      boletosGuardados.every(
        (boleto) =>
          boleto.exhibitionId === 3 &&
          boleto.ticketTypeId === 2 &&
          boleto.unitPrice === 25000 &&
          boleto.finalPrice === 20000 &&
          boleto.visitDate === "2026-04-10",
      ),
    ).toBe(true);
    expect(
      boletosGuardados.every(
        (boleto) =>
          boleto.purchasedAt.toISOString() === "2026-04-01T15:30:00.000Z",
      ),
    ).toBe(true);

    expect(cobrar).toHaveBeenCalledTimes(1);
    expect(cobrar).toHaveBeenCalledWith({
      monto: 40000,
      resultadoForzado: "aprobado",
    });
    expect(resultado.total).toBe(40000);
    expect(resultado.pago).toEqual({
      idTransaccion: "sim-test-1",
      monto: 40000,
    });
    expect(resultado.boletos).toHaveLength(2);
    for (const boleto of resultado.boletos) {
      expect(boleto.serial).toMatch(/^MA-\d+-[A-Za-z0-9_-]+$/);
      expect(boleto.tourId).toBeNull();
      expect(boleto.unitPrice).toBe(25000);
      expect(boleto.finalPrice).toBe(20000);
      expect(boleto.visitDate).toBe("2026-04-10");
    }
    expect(resultado.boletos[0].serial).not.toBe(resultado.boletos[1].serial);
  });

  it("aplica descuento 100 % sin violar 0 <= final_price <= unit_price", async () => {
    const { servicio, boletosGuardados } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({ ticketTypeId: 3, visitantes: [{ names: "Ana", surnames: "Pérez" }] }),
    );

    expect(resultado.estado).toBe("confirmada");
    expect(boletosGuardados[0].unitPrice).toBe(25000);
    expect(boletosGuardados[0].finalPrice).toBe(0);
  });

  it("no guarda boletos ni reembolsa cuando el pago es rechazado", async () => {
    const { servicio, boletos, reembolsar } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({ resultadoPagoForzado: "rechazado" }),
    );

    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado !== "rechazada") return;
    expect(resultado.codigo).toBe("pago_rechazado");
    expect(boletos.guardarVarios).not.toHaveBeenCalled();
    expect(reembolsar).not.toHaveBeenCalled();
  });

  it("compensa con reembolso si falla la persistencia tras un cobro aprobado", async () => {
    const { servicio, reembolsar, boletosGuardados } = crearDependencias({
      guardarError: new Error("fallo de persistencia"),
    });

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado.estado).toBe("error_persistencia");
    if (resultado.estado !== "error_persistencia") return;
    expect(resultado.reembolsado).toBe(true);
    expect(boletosGuardados).toHaveLength(0);
    expect(reembolsar).toHaveBeenCalledTimes(1);
    expect(reembolsar).toHaveBeenCalledWith({
      idTransaccion: "sim-test-1",
      monto: 40000,
    });
  });

  it("informa reembolso no completado si la compensación falla", async () => {
    const { servicio } = crearDependencias({
      guardarError: new Error("fallo de persistencia"),
      reembolsoRechazado: true,
    });

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado.estado).toBe("error_persistencia");
    if (resultado.estado !== "error_persistencia") return;
    expect(resultado.reembolsado).toBe(false);
    expect(resultado.motivo).toMatch(/reembolso/i);
  });

  it("rechaza exposición temporal fuera de su rango antes de cobrar", async () => {
    const { servicio, cobrar, boletos } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({ visitDate: "2026-07-01" }),
    );

    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado !== "rechazada") return;
    expect(resultado.codigo).toBe("exposicion_no_disponible");
    expect(cobrar).not.toHaveBeenCalled();
    expect(boletos.guardarVarios).not.toHaveBeenCalled();
  });

  it("acepta exposición permanente con fecha futura arbitraria", async () => {
    const { servicio, boletosGuardados } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({
        exhibitionId: 4,
        visitDate: "2035-01-01",
        visitantes: [{ names: "Ana", surnames: "Pérez" }],
      }),
    );

    expect(resultado.estado).toBe("confirmada");
    expect(boletosGuardados[0].exhibitionId).toBe(4);
    expect(boletosGuardados[0].visitDate).toBe("2035-01-01");
  });

  it("rechaza exposición inexistente", async () => {
    const { servicio, cobrar } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({ exhibitionId: 999 }),
    );

    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado !== "rechazada") return;
    expect(resultado.codigo).toBe("exposicion_no_disponible");
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("rechaza tipo de entrada inexistente", async () => {
    const { servicio, cobrar } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({ ticketTypeId: 999 }),
    );

    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado !== "rechazada") return;
    expect(resultado.codigo).toBe("validacion");
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("rechaza visitantes sin nombres o apellidos", async () => {
    const { servicio, cobrar } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({
        visitantes: [
          { names: "Ana", surnames: "Pérez" },
          { names: " ", surnames: "Gómez" },
        ],
      }),
    );

    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado !== "rechazada") return;
    expect(resultado.codigo).toBe("validacion");
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("rechaza cantidad fuera de rango (0 u 11)", async () => {
    const { servicio, cobrar } = crearDependencias();

    const sinVisitantes = await servicio.ejecutar(
      comandoBase({ visitantes: [] }),
    );
    const demasiados = await servicio.ejecutar(
      comandoBase({
        visitantes: Array.from({ length: 11 }, (_, i) => ({
          names: `Nombre ${i}`,
          surnames: "Apellido",
        })),
      }),
    );

    expect(sinVisitantes.estado).toBe("rechazada");
    expect(demasiados.estado).toBe("rechazada");
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("rechaza fecha ISO inválida", async () => {
    const { servicio, cobrar } = crearDependencias();

    const resultado = await servicio.ejecutar(
      comandoBase({ visitDate: "10/04/2026" }),
    );

    expect(resultado.estado).toBe("rechazada");
    expect(cobrar).not.toHaveBeenCalled();
  });

  it("propaga error de pasarela como rechazo de pago sin guardar", async () => {
    const { servicio, boletos } = crearDependencias({
      pasarelaError: new Error("pasarela caída"),
    });

    const resultado = await servicio.ejecutar(comandoBase());

    expect(resultado.estado).toBe("rechazada");
    if (resultado.estado !== "rechazada") return;
    expect(resultado.codigo).toBe("pago_rechazado");
    expect(boletos.guardarVarios).not.toHaveBeenCalled();
  });
});
