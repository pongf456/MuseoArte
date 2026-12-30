// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const consultarDetalleMock = vi.fn();
const cancelarReservaMock = vi.fn();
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
  MENSAJE_ERROR_CANCELACION:
    "No pudimos cancelar la reserva en este momento. Inténtalo de nuevo.",
  MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR:
    "No encontramos la reserva solicitada.",
  consultarDetalleBoletoOperador: (...args: unknown[]) =>
    consultarDetalleMock(...args),
  cancelarReservaOperador: (...args: unknown[]) =>
    cancelarReservaMock(...args),
  esquemaConsultaDetalleBoleto: {
    safeParse: (datos: { boletoId?: unknown }) =>
      typeof datos?.boletoId === "number" &&
      Number.isInteger(datos.boletoId) &&
      datos.boletoId > 0
        ? { success: true, data: datos }
        : { success: false, error: { issues: [] } },
  },
  generarQrDataUrlSerial: (...args: unknown[]) => generarQrMock(...args),
}));

import { ErrorAutorizacion } from "@/modules/identidad";
import {
  cancelarReservaOperadorAction,
  consultarDetalleBoletoOperadorAction,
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

describe("acción de detalle de boleto del operador", () => {
  beforeEach(() => {
    consultarDetalleMock.mockReset();
    generarQrMock.mockReset();
    requerirRolMock.mockReset();
  });

  it("permite al operador consultar el detalle y genera el QR", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
    consultarDetalleMock.mockResolvedValue(boleto);
    generarQrMock.mockResolvedValue("data:image/png;base64,QR");

    const resultado = await consultarDetalleBoletoOperadorAction(7);

    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(consultarDetalleMock).toHaveBeenCalledWith(7);
    expect(generarQrMock).toHaveBeenCalledWith("MA-7-firma");
    expect(resultado).toEqual({
      ok: true,
      boleto: { ...boleto, qrDataUrl: "data:image/png;base64,QR" },
    });
  });

  it("rechaza a un usuario sin rol Operador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    );

    const resultado = await consultarDetalleBoletoOperadorAction(7);

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para consultar reservas.",
    });
    expect(consultarDetalleMock).not.toHaveBeenCalled();
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    );

    const resultado = await consultarDetalleBoletoOperadorAction(7);

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para consultar reservas.",
    });
    expect(consultarDetalleMock).not.toHaveBeenCalled();
  });

  it("rechaza IDs inválidos o boletos inexistentes sin generar QR", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });

    const invalido = await consultarDetalleBoletoOperadorAction(0);
    expect(invalido).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "No encontramos el boleto solicitado.",
    });
    expect(consultarDetalleMock).not.toHaveBeenCalled();

    consultarDetalleMock.mockResolvedValue(null);
    const inexistente = await consultarDetalleBoletoOperadorAction(99);
    expect(inexistente).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "No encontramos el boleto solicitado.",
    });
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso falla", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
    consultarDetalleMock.mockRejectedValue(new Error("Falta DATABASE_URL"));

    const resultado = await consultarDetalleBoletoOperadorAction(7);

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No pudimos consultar el boleto. Inténtalo de nuevo.",
    });
    expect(generarQrMock).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });
});

describe("acción de cancelación de reserva del operador", () => {
  beforeEach(() => {
    cancelarReservaMock.mockReset();
    requerirRolMock.mockReset();
  });

  it("permite al operador cancelar una reserva y devuelve el reembolso simulado", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
    cancelarReservaMock.mockResolvedValue({
      estado: "cancelada",
      boletoId: 7,
      reembolso: {
        idTransaccion: "boleto-7-1",
        monto: 20000,
        simulado: true,
      },
    });

    const resultado = await cancelarReservaOperadorAction(7);

    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(cancelarReservaMock).toHaveBeenCalledWith({ boletoId: 7 });
    expect(resultado).toEqual({
      ok: true,
      boletoId: 7,
      reembolso: {
        idTransaccion: "boleto-7-1",
        monto: 20000,
        simulado: true,
      },
    });
  });

  it("rechaza a un usuario sin rol Operador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    );

    const resultado = await cancelarReservaOperadorAction(7);

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "No tienes permiso para cancelar reservas.",
    });
    expect(cancelarReservaMock).not.toHaveBeenCalled();
  });

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    );

    const resultado = await cancelarReservaOperadorAction(7);

    expect(resultado).toEqual({
      ok: false,
      codigo: "sin_permiso",
      mensaje: "Inicia sesión para cancelar reservas.",
    });
    expect(cancelarReservaMock).not.toHaveBeenCalled();
  });

  it("rechaza IDs inválidos sin invocar el caso de uso", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });

    for (const id of [0, -2, 1.5, "7", null]) {
      const resultado = await cancelarReservaOperadorAction(id);
      expect(resultado).toEqual({
        ok: false,
        codigo: "no_encontrado",
        mensaje: "No encontramos la reserva solicitada.",
      });
    }
    expect(cancelarReservaMock).not.toHaveBeenCalled();
  });

  it("propaga errores controlados de reserva inexistente, no cancelable, reembolso y persistencia", async () => {
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });

    cancelarReservaMock.mockResolvedValue({
      estado: "no_encontrada",
      motivo: "No encontramos la reserva solicitada.",
    });
    expect(await cancelarReservaOperadorAction(7)).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: "No encontramos la reserva solicitada.",
    });

    cancelarReservaMock.mockResolvedValue({
      estado: "no_cancelable",
      motivo: "sin_visita_guiada",
      mensaje: "Este boleto no corresponde a una reserva de visita guiada y no se puede cancelar.",
    });
    expect(await cancelarReservaOperadorAction(7)).toEqual({
      ok: false,
      codigo: "no_cancelable",
      mensaje:
        "Este boleto no corresponde a una reserva de visita guiada y no se puede cancelar.",
    });

    cancelarReservaMock.mockResolvedValue({
      estado: "reembolso_rechazado",
      motivo: "No pudimos completar el reembolso simulado.",
    });
    expect(await cancelarReservaOperadorAction(7)).toEqual({
      ok: false,
      codigo: "error",
      mensaje: "No pudimos completar el reembolso simulado.",
    });

    cancelarReservaMock.mockResolvedValue({
      estado: "error_persistencia",
      motivo: "El reembolso simulado fue aprobado, pero no se pudo eliminar la reserva.",
    });
    expect(await cancelarReservaOperadorAction(7)).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "El reembolso simulado fue aprobado, pero no se pudo eliminar la reserva.",
    });
  });

  it("devuelve error genérico si el caso de uso lanza sin filtrar detalles", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
    cancelarReservaMock.mockRejectedValue(new Error("DATABASE_URL faltante"));

    const resultado = await cancelarReservaOperadorAction(7);

    expect(resultado).toEqual({
      ok: false,
      codigo: "error",
      mensaje:
        "No pudimos cancelar la reserva en este momento. Inténtalo de nuevo.",
    });
    expect(JSON.stringify(resultado)).not.toContain("DATABASE_URL");
    errorSpy.mockRestore();
  });
});
