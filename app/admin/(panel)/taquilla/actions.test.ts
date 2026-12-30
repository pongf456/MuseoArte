// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const comprarEntradaMock = vi.fn();
const generarQrMock = vi.fn();
const requerirRolMock = vi.fn();

vi.mock("@/modules/identidad", () => {
  class ErrorAutorizacion extends Error {
    readonly motivo: string;
    constructor(motivo: string, mensaje: string) {
      super(mensaje);
      this.name = "ErrorAutorizacion";
      this.motivo = motivo;
    }
  }
  return {
    ErrorAutorizacion,
    requerirRol: (...args: unknown[]) => requerirRolMock(...args),
  };
});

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

import { ErrorAutorizacion } from "@/modules/identidad";
import { venderEntradaTaquillaAction } from "./actions";

const comando = {
  exhibitionId: 3,
  ticketTypeId: 2,
  visitDate: "2026-04-10",
  visitantes: [
    { names: "Ana", surnames: "Pérez" },
    { names: "Luis", surnames: "Gómez" },
  ],
  resultadoPagoForzado: "aprobado" as const,
};

describe("acción de venta en taquilla", () => {
  beforeEach(() => {
    comprarEntradaMock.mockReset();
    generarQrMock.mockReset();
    requerirRolMock.mockReset();
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
  });

  it("rechaza a un usuario sin rol Operador sin invocar la compra", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    );

    const respuesta = await venderEntradaTaquillaAction(comando);

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "sin_permiso",
      motivo: "No tienes permiso para vender entradas en taquilla.",
    });
    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(comprarEntradaMock).not.toHaveBeenCalled();
  });

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    );

    const respuesta = await venderEntradaTaquillaAction(comando);

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "sin_permiso",
      motivo: "Inicia sesión para vender entradas en taquilla.",
    });
    expect(comprarEntradaMock).not.toHaveBeenCalled();
  });

  it("rechaza datos con forma inválida sin invocar el caso de uso", async () => {
    const respuesta = await venderEntradaTaquillaAction({ visitantes: "no-es-lista" });

    expect(respuesta.estado).toBe("rechazada");
    expect(comprarEntradaMock).not.toHaveBeenCalled();
  });

  it("devuelve la confirmación con QR por cada serial emitido", async () => {
    comprarEntradaMock.mockResolvedValue({
      estado: "confirmada",
      total: 40000,
      pago: { idTransaccion: "sim-1", monto: 40000 },
      boletos: [
        {
          id: 10,
          serial: "MA-10-firma-ana",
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
        {
          id: 11,
          serial: "MA-11-firma-luis",
          names: "Luis",
          surnames: "Gómez",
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
    generarQrMock
      .mockResolvedValueOnce("data:image/png;base64,QRANA")
      .mockResolvedValueOnce("data:image/png;base64,QRLUIS");

    const respuesta = await venderEntradaTaquillaAction(comando);

    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(comprarEntradaMock).toHaveBeenCalledWith(comando);
    expect(generarQrMock).toHaveBeenCalledTimes(2);
    expect(generarQrMock).toHaveBeenNthCalledWith(1, "MA-10-firma-ana");
    expect(generarQrMock).toHaveBeenNthCalledWith(2, "MA-11-firma-luis");
    expect(respuesta).toEqual({
      estado: "confirmada",
      total: 40000,
      idTransaccion: "sim-1",
      boletos: [
        {
          id: 10,
          serial: "MA-10-firma-ana",
          names: "Ana",
          surnames: "Pérez",
          visitDate: "2026-04-10",
          unitPrice: 25000,
          finalPrice: 20000,
          qrDataUrl: "data:image/png;base64,QRANA",
        },
        {
          id: 11,
          serial: "MA-11-firma-luis",
          names: "Luis",
          surnames: "Gómez",
          visitDate: "2026-04-10",
          unitPrice: 25000,
          finalPrice: 20000,
          qrDataUrl: "data:image/png;base64,QRLUIS",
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

    const respuesta = await venderEntradaTaquillaAction(comando);

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("propaga error de persistencia con reembolso sin generar QR", async () => {
    comprarEntradaMock.mockResolvedValue({
      estado: "error_persistencia",
      motivo: "El pago simulado fue reembolsado; no se emitió ningún boleto.",
      reembolsado: true,
    });

    const respuesta = await venderEntradaTaquillaAction(comando);

    expect(respuesta.estado).toBe("error_persistencia");
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso lanza", async () => {
    comprarEntradaMock.mockRejectedValue(new Error("DATABASE_URL faltante"));
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});

    const respuesta = await venderEntradaTaquillaAction(comando);

    expect(respuesta.estado).toBe("error");
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("DATABASE_URL");
    }
    consoleSpy.mockRestore();
  });
});
