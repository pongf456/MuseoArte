// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MENSAJE_LIMITE_INTENTOS,
  REGLA_PUBLICA_COMPRA_POR_IP,
  reiniciarLimitadorPublico,
} from "@/lib/seguridad/limitador-publico";

const headersMock = vi.hoisted(() => vi.fn<() => Promise<Headers>>());
const comprarEntradaMock = vi.fn();
const generarQrMock = vi.fn();

vi.mock("next/headers", () => ({ headers: () => headersMock() }));

vi.mock("@/modules/ventas", () => ({
  comprarEntrada: (...args: unknown[]) => comprarEntradaMock(...args),
  esquemaComandoCompraEntrada: {
    safeParse: (datos: unknown) => {
      if (
        datos &&
        typeof datos === "object" &&
        Array.isArray((datos as { visitantes?: unknown }).visitantes)
      ) {
        return { success: true, data: datos };
      }
      return { success: false, error: { issues: [] } };
    },
  },
  generarQrDataUrlSerial: (...args: unknown[]) => generarQrMock(...args),
}));

import { comprarEntradaAction } from "./actions";

const comando = {
  exhibitionId: 3,
  ticketTypeId: 2,
  visitDate: "2026-04-10",
  visitantes: [{ names: "Ana", surnames: "Pérez" }],
  resultadoPagoForzado: "aprobado" as const,
};

let secuenciaIp = 0;

function ipNueva(): string {
  secuenciaIp += 1;
  return `198.51.100.${secuenciaIp}`;
}

function usarIp(ip: string): void {
  headersMock.mockResolvedValue(new Headers({ "cf-connecting-ip": ip }));
}

describe("acción de compra de entradas", () => {
  beforeEach(() => {
    comprarEntradaMock.mockReset();
    generarQrMock.mockReset();
    headersMock.mockReset();
    usarIp(ipNueva());
    reiniciarLimitadorPublico();
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("rechaza datos con forma inválida sin invocar el caso de uso", async () => {
    const respuesta = await comprarEntradaAction({ visitantes: "no-es-lista" });

    expect(respuesta.estado).toBe("rechazada");
    expect(comprarEntradaMock).not.toHaveBeenCalled();
  });

  it("devuelve la confirmación con QR por cada serial emitido", async () => {
    comprarEntradaMock.mockResolvedValue({
      estado: "confirmada",
      total: 20000,
      pago: { idTransaccion: "sim-1", monto: 20000 },
      boletos: [
        {
          id: 10,
          serial: "MA-10-firma",
          names: "Ana",
          surnames: "Pérez",
          exhibitionId: 3,
          ticketTypeId: 2,
          tourId: null,
          unitPrice: 25000,
          finalPrice: 20000,
          purchasedAt: "2026-04-01T15:30:00.000Z",
          visitDate: "2026-04-10",
        },
      ],
    });
    generarQrMock.mockResolvedValue("data:image/png;base64,QR");

    const respuesta = await comprarEntradaAction(comando);

    expect(comprarEntradaMock).toHaveBeenCalledWith(comando);
    expect(generarQrMock).toHaveBeenCalledWith("MA-10-firma");
    expect(respuesta).toEqual({
      estado: "confirmada",
      total: 20000,
      idTransaccion: "sim-1",
      boletos: [
        {
          id: 10,
          serial: "MA-10-firma",
          names: "Ana",
          surnames: "Pérez",
          visitDate: "2026-04-10",
          unitPrice: 25000,
          finalPrice: 20000,
          qrDataUrl: "data:image/png;base64,QR",
        },
      ],
    });
  });

  it("propaga rechazo de negocio sin generar QR", async () => {
    comprarEntradaMock.mockResolvedValue({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });

    const respuesta = await comprarEntradaAction(comando);

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso lanza", async () => {
    comprarEntradaMock.mockRejectedValue(new Error("DATABASE_URL faltante"));

    const respuesta = await comprarEntradaAction(comando);

    expect(respuesta.estado).toBe("error");
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("DATABASE_URL");
    }
  });

  it("bloquea tras agotar el límite por IP sin invocar la compra", async () => {
    usarIp("203.0.113.10");
    comprarEntradaMock.mockResolvedValue({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });

    for (let i = 0; i < REGLA_PUBLICA_COMPRA_POR_IP.limite; i++) {
      await comprarEntradaAction(comando);
    }
    comprarEntradaMock.mockClear();

    const bloqueada = await comprarEntradaAction(comando);
    expect(bloqueada).toEqual({
      estado: "error",
      motivo: MENSAJE_LIMITE_INTENTOS,
    });
    expect(comprarEntradaMock).not.toHaveBeenCalled();

    usarIp(ipNueva());
    await comprarEntradaAction(comando);
    expect(comprarEntradaMock).toHaveBeenCalledTimes(1);
  });
});
