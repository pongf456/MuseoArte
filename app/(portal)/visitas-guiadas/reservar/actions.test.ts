// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MENSAJE_LIMITE_INTENTOS,
  REGLA_PUBLICA_CONSULTA_TOURS_POR_IP,
  REGLA_PUBLICA_RESERVA_POR_IP,
  reiniciarLimitadorPublico,
} from "@/lib/seguridad/limitador-publico";

const headersMock = vi.hoisted(() => vi.fn<() => Promise<Headers>>());
const consultarToursMock = vi.fn();
const reservarVisitaMock = vi.fn();
const generarQrMock = vi.fn();

vi.mock("next/headers", () => ({ headers: () => headersMock() }));

vi.mock("@/modules/ventas", () => ({
  consultarToursVisitaGuiada: (...args: unknown[]) =>
    consultarToursMock(...args),
  reservarVisitaGuiada: (...args: unknown[]) => reservarVisitaMock(...args),
  generarQrDataUrlSerial: (...args: unknown[]) => generarQrMock(...args),
  esquemaComandoReservaVisitaGuiada: {
    safeParse: (datos: unknown) => {
      if (
        datos &&
        typeof datos === "object" &&
        Array.isArray((datos as { visitantes?: unknown }).visitantes) &&
        typeof (datos as { tourId?: unknown }).tourId === "number"
      ) {
        return { success: true, data: datos };
      }
      return { success: false, error: { issues: [] } };
    },
  },
  esquemaConsultaToursVisitaGuiada: {
    safeParse: (datos: unknown) => {
      if (
        datos &&
        typeof datos === "object" &&
        typeof (datos as { visitDate?: unknown }).visitDate === "string" &&
        typeof (datos as { languageId?: unknown }).languageId === "number"
      ) {
        return { success: true, data: datos };
      }
      return { success: false, error: { issues: [] } };
    },
  },
}));

import {
  consultarToursReservaAction,
  reservarVisitaGuiadaAction,
} from "./actions";

const comando = {
  exhibitionId: 3,
  ticketTypeId: 2,
  tourId: 20,
  languageId: 1,
  visitDate: "2026-04-14",
  visitantes: [{ names: "Ana", surnames: "Pérez" }],
  resultadoPagoForzado: "aprobado" as const,
};

const tourConfirmado = {
  id: 20,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  idioma: { id: 1, tag: "es" },
};

let secuenciaIp = 0;

function ipNueva(): string {
  secuenciaIp += 1;
  return `198.51.100.${secuenciaIp}`;
}

function usarIp(ip: string): void {
  headersMock.mockResolvedValue(new Headers({ "cf-connecting-ip": ip }));
}

describe("acciones de reserva de visita guiada", () => {
  beforeEach(() => {
    consultarToursMock.mockReset();
    reservarVisitaMock.mockReset();
    generarQrMock.mockReset();
    headersMock.mockReset();
    usarIp(ipNueva());
    reiniciarLimitadorPublico();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("consulta tours disponibles y valida la entrada", async () => {
    const respuestaInvalida = await consultarToursReservaAction({
      visitDate: "2026-04-14",
    });
    expect(respuestaInvalida.estado).toBe("error");
    expect(consultarToursMock).not.toHaveBeenCalled();

    consultarToursMock.mockResolvedValue([
      {
        id: 20,
        guia: { id: 4, names: "Sofía", surnames: "Vargas" },
        horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
        maxCapacity: 10,
        cupoOcupado: 7,
        cupoRestante: 3,
      },
    ]);

    const respuesta = await consultarToursReservaAction({
      visitDate: "2026-04-14",
      languageId: 1,
    });

    expect(consultarToursMock).toHaveBeenCalledWith({
      visitDate: "2026-04-14",
      languageId: 1,
    });
    expect(respuesta.estado).toBe("ok");
    if (respuesta.estado === "ok") {
      expect(respuesta.tours).toHaveLength(1);
      expect(respuesta.tours[0].cupoRestante).toBe(3);
    }
  });

  it("devuelve error genérico si falla la consulta de tours", async () => {
    consultarToursMock.mockRejectedValue(new Error("DATABASE_URL faltante"));
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const respuesta = await consultarToursReservaAction({
      visitDate: "2026-04-14",
      languageId: 1,
    });

    expect(respuesta.estado).toBe("error");
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("DATABASE_URL");
    }
    consoleSpy.mockRestore();
  });

  it("rechaza datos de reserva con forma inválida sin invocar el caso de uso", async () => {
    const respuesta = await reservarVisitaGuiadaAction({
      visitantes: "no-es-lista",
    });

    expect(respuesta.estado).toBe("rechazada");
    expect(reservarVisitaMock).not.toHaveBeenCalled();
  });

  it("devuelve la confirmación con QR por serial y datos del tour", async () => {
    reservarVisitaMock.mockResolvedValue({
      estado: "confirmada",
      total: 40000,
      pago: { idTransaccion: "sim-1", monto: 40000 },
      tour: tourConfirmado,
      boletos: [
        {
          id: 10,
          serial: "MA-10-firma-ana",
          names: "Ana",
          surnames: "Pérez",
          exhibitionId: 3,
          ticketTypeId: 2,
          tourId: 20,
          unitPrice: 25000,
          finalPrice: 20000,
          purchasedAt: "2026-04-01T15:30:00.000Z",
          visitDate: "2026-04-14",
        },
        {
          id: 11,
          serial: "MA-11-firma-luis",
          names: "Luis",
          surnames: "Gómez",
          exhibitionId: 3,
          ticketTypeId: 2,
          tourId: 20,
          unitPrice: 25000,
          finalPrice: 20000,
          purchasedAt: "2026-04-01T15:30:00.000Z",
          visitDate: "2026-04-14",
        },
      ],
    });
    generarQrMock.mockImplementation(async (serial: string) => `qr-${serial}`);

    const respuesta = await reservarVisitaGuiadaAction(comando);

    expect(reservarVisitaMock).toHaveBeenCalledWith(comando);
    expect(generarQrMock).toHaveBeenCalledWith("MA-10-firma-ana");
    expect(generarQrMock).toHaveBeenCalledWith("MA-11-firma-luis");
    expect(respuesta).toEqual({
      estado: "confirmada",
      total: 40000,
      idTransaccion: "sim-1",
      tour: tourConfirmado,
      boletos: [
        {
          id: 10,
          serial: "MA-10-firma-ana",
          names: "Ana",
          surnames: "Pérez",
          visitDate: "2026-04-14",
          unitPrice: 25000,
          finalPrice: 20000,
          qrDataUrl: "qr-MA-10-firma-ana",
        },
        {
          id: 11,
          serial: "MA-11-firma-luis",
          names: "Luis",
          surnames: "Gómez",
          visitDate: "2026-04-14",
          unitPrice: 25000,
          finalPrice: 20000,
          qrDataUrl: "qr-MA-11-firma-luis",
        },
      ],
    });
  });

  it("propaga rechazo de negocio sin generar QR", async () => {
    reservarVisitaMock.mockResolvedValue({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });

    const respuesta = await reservarVisitaGuiadaAction(comando);

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso lanza", async () => {
    reservarVisitaMock.mockRejectedValue(new Error("TICKET_SIGNING_SECRET"));
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const respuesta = await reservarVisitaGuiadaAction(comando);

    expect(respuesta.estado).toBe("error");
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("TICKET_SIGNING_SECRET");
    }
    consoleSpy.mockRestore();
  });

  it("bloquea la reserva tras agotar el límite por IP sin invocar el caso de uso", async () => {
    usarIp("203.0.113.20");
    reservarVisitaMock.mockResolvedValue({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });

    for (let i = 0; i < REGLA_PUBLICA_RESERVA_POR_IP.limite; i++) {
      await reservarVisitaGuiadaAction(comando);
    }
    reservarVisitaMock.mockClear();

    const bloqueada = await reservarVisitaGuiadaAction(comando);
    expect(bloqueada).toEqual({
      estado: "error",
      motivo: MENSAJE_LIMITE_INTENTOS,
    });
    expect(reservarVisitaMock).not.toHaveBeenCalled();

    usarIp(ipNueva());
    await reservarVisitaGuiadaAction(comando);
    expect(reservarVisitaMock).toHaveBeenCalledTimes(1);
  });

  it("bloquea la consulta de tours tras agotar el límite por IP", async () => {
    usarIp("203.0.113.21");
    consultarToursMock.mockResolvedValue([]);
    const consulta = { visitDate: "2026-04-14", languageId: 1 };

    for (let i = 0; i < REGLA_PUBLICA_CONSULTA_TOURS_POR_IP.limite; i++) {
      await consultarToursReservaAction(consulta);
    }
    consultarToursMock.mockClear();

    const bloqueada = await consultarToursReservaAction(consulta);
    expect(bloqueada).toEqual({
      estado: "error",
      motivo: MENSAJE_LIMITE_INTENTOS,
    });
    expect(consultarToursMock).not.toHaveBeenCalled();
  });
});
