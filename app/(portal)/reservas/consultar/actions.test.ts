// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const consultarMock = vi.fn();
const cancelarMock = vi.fn();
const generarQrMock = vi.fn();

vi.mock("@/modules/ventas", () => ({
  MENSAJE_BOLETO_NO_ENCONTRADO:
    "No encontramos un boleto que coincida con los datos ingresados.",
  MENSAJE_ERROR_CANCELACION:
    "No pudimos cancelar la reserva en este momento. Inténtalo de nuevo.",
  consultarBoletoVisitante: (...args: unknown[]) => consultarMock(...args),
  cancelarReservaVisitante: (...args: unknown[]) => cancelarMock(...args),
  esquemaConsultaBoletoVisitante: {
    safeParse: (datos: unknown) => {
      if (
        datos &&
        typeof datos === "object" &&
        ((datos as { modo?: unknown }).modo === "datos" ||
          (datos as { modo?: unknown }).modo === "serial")
      ) {
        return { success: true, data: datos };
      }
      return { success: false, error: { issues: [] } };
    },
  },
  generarQrDataUrlSerial: (...args: unknown[]) => generarQrMock(...args),
}));

import {
  cancelarReservaVisitanteAction,
  consultarBoletoVisitanteAction,
} from "./actions";

const boleto = {
  id: 7,
  serial: "MA-7-firma",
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
};

const comando = {
  modo: "datos" as const,
  boletoId: 7,
  names: "Ana",
  surnames: "Pérez",
};

describe("acción de consulta pública de boleto", () => {
  beforeEach(() => {
    consultarMock.mockReset();
    generarQrMock.mockReset();
  });

  it("rechaza datos con forma inválida con el mensaje genérico sin invocar el caso de uso", async () => {
    const respuesta = await consultarBoletoVisitanteAction({ modo: "otro" });

    expect(respuesta).toEqual({
      estado: "no_encontrado",
      motivo: "No encontramos un boleto que coincida con los datos ingresados.",
    });
    expect(consultarMock).not.toHaveBeenCalled();
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve el detalle encontrado y genera el QR del serial", async () => {
    consultarMock.mockResolvedValue({
      estado: "encontrado",
      boleto,
    });
    generarQrMock.mockResolvedValue("data:image/png;base64,QR");

    const respuesta = await consultarBoletoVisitanteAction(comando);

    expect(consultarMock).toHaveBeenCalledWith(comando);
    expect(generarQrMock).toHaveBeenCalledWith("MA-7-firma");
    expect(respuesta).toEqual({
      estado: "encontrado",
      boleto: { ...boleto, qrDataUrl: "data:image/png;base64,QR" },
    });
  });

  it("propaga el rechazo genérico sin generar QR", async () => {
    consultarMock.mockResolvedValue({
      estado: "no_encontrado",
      motivo:
        "No encontramos un boleto que coincida con los datos ingresados.",
    });

    const respuesta = await consultarBoletoVisitanteAction(comando);

    expect(respuesta).toEqual({
      estado: "no_encontrado",
      motivo:
        "No encontramos un boleto que coincida con los datos ingresados.",
    });
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso lanza", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    consultarMock.mockRejectedValue(new Error("DATABASE_URL faltante"));

    const respuesta = await consultarBoletoVisitanteAction(comando);

    expect(respuesta.estado).toBe("error");
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("DATABASE_URL");
    }
    expect(generarQrMock).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe("acción de cancelación pública de reserva de visita guiada", () => {
  beforeEach(() => {
    cancelarMock.mockReset();
  });

  it("rechaza datos con forma inválida con el mensaje genérico sin invocar el caso de uso", async () => {
    const respuesta = await cancelarReservaVisitanteAction({ modo: "otro" });

    expect(respuesta).toEqual({
      estado: "error",
      motivo: "No encontramos un boleto que coincida con los datos ingresados.",
    });
    expect(cancelarMock).not.toHaveBeenCalled();
  });

  it("devuelve la cancelación con el reembolso simulado", async () => {
    cancelarMock.mockResolvedValue({
      estado: "cancelada",
      boletoId: 7,
      reembolso: {
        idTransaccion: "boleto-7-1",
        monto: 20000,
        simulado: true,
      },
    });

    const respuesta = await cancelarReservaVisitanteAction(comando);

    expect(cancelarMock).toHaveBeenCalledWith(comando);
    expect(respuesta).toEqual({
      estado: "cancelada",
      boletoId: 7,
      reembolso: {
        idTransaccion: "boleto-7-1",
        monto: 20000,
        simulado: true,
      },
    });
  });

  it("propaga mensajes controlados de no encontrada, no cancelable y fallos de reembolso o persistencia", async () => {
    cancelarMock.mockResolvedValue({
      estado: "no_encontrada",
      motivo: "No encontramos un boleto que coincida con los datos ingresados.",
    });
    expect(await cancelarReservaVisitanteAction(comando)).toEqual({
      estado: "error",
      motivo: "No encontramos un boleto que coincida con los datos ingresados.",
    });

    cancelarMock.mockResolvedValue({
      estado: "no_cancelable",
      motivo: "visita_pasada",
      mensaje: "Esta visita guiada ya ocurrió y no se puede cancelar.",
    });
    expect(await cancelarReservaVisitanteAction(comando)).toEqual({
      estado: "error",
      motivo: "Esta visita guiada ya ocurrió y no se puede cancelar.",
    });

    cancelarMock.mockResolvedValue({
      estado: "reembolso_rechazado",
      motivo: "No pudimos completar el reembolso simulado.",
    });
    expect(await cancelarReservaVisitanteAction(comando)).toEqual({
      estado: "error",
      motivo: "No pudimos completar el reembolso simulado.",
    });

    cancelarMock.mockResolvedValue({
      estado: "error_persistencia",
      motivo: "El reembolso simulado fue aprobado, pero no se pudo eliminar la reserva.",
    });
    expect(await cancelarReservaVisitanteAction(comando)).toEqual({
      estado: "error",
      motivo:
        "El reembolso simulado fue aprobado, pero no se pudo eliminar la reserva.",
    });
  });

  it("devuelve error genérico si el caso de uso lanza sin filtrar detalles", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    cancelarMock.mockRejectedValue(new Error("DATABASE_URL faltante"));

    const respuesta = await cancelarReservaVisitanteAction(comando);

    expect(respuesta).toEqual({
      estado: "error",
      motivo:
        "No pudimos cancelar la reserva en este momento. Inténtalo de nuevo.",
    });
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("DATABASE_URL");
    }
    errorSpy.mockRestore();
  });
});
