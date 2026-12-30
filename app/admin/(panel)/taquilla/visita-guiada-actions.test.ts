// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const consultarToursMock = vi.fn();
const reservarVisitaMock = vi.fn();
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
        typeof (datos as { tourId?: unknown }).tourId === "number" &&
        typeof (datos as { languageId?: unknown }).languageId === "number"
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

import { ErrorAutorizacion } from "@/modules/identidad";
import {
  consultarToursTaquillaAction,
  reservarVisitaTaquillaAction,
} from "./visita-guiada-actions";

const comando = {
  exhibitionId: 3,
  ticketTypeId: 2,
  tourId: 20,
  languageId: 1,
  visitDate: "2026-04-14",
  visitantes: [
    { names: "Ana", surnames: "Pérez" },
    { names: "Luis", surnames: "Gómez" },
  ],
  resultadoPagoForzado: "aprobado" as const,
};

const tourConfirmado = {
  id: 20,
  guia: { id: 4, names: "Sofía", surnames: "Vargas" },
  horario: { id: 7, day: 2, startTime: "09:00", endTime: "11:00" },
  idioma: { id: 1, tag: "es" },
};

describe("acciones de reserva de visita guiada en taquilla", () => {
  beforeEach(() => {
    consultarToursMock.mockReset();
    reservarVisitaMock.mockReset();
    generarQrMock.mockReset();
    requerirRolMock.mockReset();
    requerirRolMock.mockResolvedValue({ id: 1, roles: ["operator"] });
  });

  it("rechaza a un usuario sin rol Operador sin invocar el caso de uso", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_rol", "sin permiso"),
    );

    const respuesta = await reservarVisitaTaquillaAction(comando);
    const tours = await consultarToursTaquillaAction({
      visitDate: "2026-04-14",
      languageId: 1,
    });

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "sin_permiso",
      motivo: "No tienes permiso para reservar visitas guiadas en taquilla.",
    });
    expect(tours).toEqual({
      estado: "error",
      motivo: "No tienes permiso para consultar visitas guiadas en taquilla.",
    });
    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(reservarVisitaMock).not.toHaveBeenCalled();
    expect(consultarToursMock).not.toHaveBeenCalled();
  });

  it("rechaza sin sesión con mensaje de inicio de sesión", async () => {
    requerirRolMock.mockRejectedValue(
      new ErrorAutorizacion("sin_sesion", "sin sesión"),
    );

    const respuesta = await reservarVisitaTaquillaAction(comando);

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "sin_permiso",
      motivo: "Inicia sesión para reservar visitas guiadas en taquilla.",
    });
    expect(reservarVisitaMock).not.toHaveBeenCalled();
  });

  it("consulta tours disponibles y valida la entrada", async () => {
    const invalida = await consultarToursTaquillaAction({ visitDate: "2026-04-14" });
    expect(invalida.estado).toBe("error");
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

    const respuesta = await consultarToursTaquillaAction({
      visitDate: "2026-04-14",
      languageId: 1,
    });

    expect(requerirRolMock).toHaveBeenCalledWith("operator");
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

    const respuesta = await consultarToursTaquillaAction({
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
    const respuesta = await reservarVisitaTaquillaAction({
      visitantes: "no-es-lista",
    });

    expect(respuesta).toEqual({
      estado: "rechazada",
      codigo: "validacion",
      motivo: "Revisa los datos de la reserva e inténtalo de nuevo.",
    });
    expect(reservarVisitaMock).not.toHaveBeenCalled();
  });

  it("devuelve la confirmación con QR por serial y datos del tour", async () => {
    reservarVisitaMock.mockResolvedValue({
      estado: "confirmada",
      total: 40000,
      pago: { idTransaccion: "sim-taquilla-1", monto: 40000 },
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
    generarQrMock
      .mockResolvedValueOnce("data:image/png;base64,QRANA")
      .mockResolvedValueOnce("data:image/png;base64,QRLUIS");

    const respuesta = await reservarVisitaTaquillaAction(comando);

    expect(requerirRolMock).toHaveBeenCalledWith("operator");
    expect(reservarVisitaMock).toHaveBeenCalledWith(comando);
    expect(generarQrMock).toHaveBeenCalledTimes(2);
    expect(generarQrMock).toHaveBeenNthCalledWith(1, "MA-10-firma-ana");
    expect(generarQrMock).toHaveBeenNthCalledWith(2, "MA-11-firma-luis");
    expect(respuesta).toEqual({
      estado: "confirmada",
      total: 40000,
      idTransaccion: "sim-taquilla-1",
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
          qrDataUrl: "data:image/png;base64,QRANA",
        },
        {
          id: 11,
          serial: "MA-11-firma-luis",
          names: "Luis",
          surnames: "Gómez",
          visitDate: "2026-04-14",
          unitPrice: 25000,
          finalPrice: 20000,
          qrDataUrl: "data:image/png;base64,QRLUIS",
        },
      ],
    });
  });

  it("propaga pago rechazado y cupo insuficiente sin generar QR", async () => {
    reservarVisitaMock.mockResolvedValueOnce({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });

    const pagoRechazado = await reservarVisitaTaquillaAction(comando);
    expect(pagoRechazado).toEqual({
      estado: "rechazada",
      codigo: "pago_rechazado",
      motivo: "El pago fue rechazado.",
    });

    reservarVisitaMock.mockResolvedValueOnce({
      estado: "rechazada",
      codigo: "cupo_insuficiente",
      motivo: "Solo quedan 2 cupos disponibles para este tour en la fecha elegida.",
    });
    const sinCupo = await reservarVisitaTaquillaAction(comando);
    expect(sinCupo.estado).toBe("rechazada");
    if (sinCupo.estado === "rechazada") {
      expect(sinCupo.codigo).toBe("cupo_insuficiente");
    }
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("propaga error de persistencia con reembolso sin generar QR", async () => {
    reservarVisitaMock.mockResolvedValue({
      estado: "error_persistencia",
      motivo:
        "No se pudo guardar la reserva. El pago simulado fue reembolsado; no se emitió ningún boleto.",
      reembolsado: true,
    });

    const respuesta = await reservarVisitaTaquillaAction(comando);

    expect(respuesta.estado).toBe("error_persistencia");
    if (respuesta.estado === "error_persistencia") {
      expect(respuesta.reembolsado).toBe(true);
    }
    expect(generarQrMock).not.toHaveBeenCalled();
  });

  it("devuelve error comprensible si el caso de uso lanza", async () => {
    reservarVisitaMock.mockRejectedValue(new Error("DATABASE_URL faltante"));
    const consoleSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});

    const respuesta = await reservarVisitaTaquillaAction(comando);

    expect(respuesta.estado).toBe("error");
    if (respuesta.estado === "error") {
      expect(respuesta.motivo).not.toContain("DATABASE_URL");
    }
    consoleSpy.mockRestore();
  });
});
