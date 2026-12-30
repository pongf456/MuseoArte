import { describe, expect, it, vi } from "vitest";
import { FirmadorHmac } from "../adapters/firmador-hmac";
import {
  MENSAJE_BOLETO_NO_ENCONTRADO,
  aMetadatosBoleto,
} from "../domain/consulta-boleto";
import {
  MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO,
  MENSAJE_NO_ES_VISITA_GUIADA,
  MENSAJE_REEMBOLSO_RECHAZADO,
  MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
  MENSAJE_VISITA_YA_OCURRIO,
  idTransaccionReembolsoBoleto,
} from "../domain/cancelacion-reserva";
import type { Boleto } from "../domain/compra-entrada";
import type { BoletosCancelacion } from "../ports/out/boletos-cancelacion";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { PasarelaPago } from "../ports/out/pasarela-pago";
import type { ResultadoReembolso } from "./dto";
import { generarSerialBoletoConFirmador } from "./serial-boleto";
import {
  ServicioCancelarReservaOperador,
  ServicioCancelarReservaVisitante,
} from "./servicio-cancelar-reserva";

const SECRETO = "secreto-de-prueba-cancelacion";
// 15:00 UTC = 10:00 en Bogotá del 2027-01-04.
const AHORA = () => new Date("2027-01-04T15:00:00.000Z");
const HOY = "2027-01-04";

const boletoTour: Boleto = {
  id: 4,
  exhibitionId: 3,
  ticketTypeId: 2,
  tourId: 2,
  names: "Ana",
  surnames: "Pérez",
  unitPrice: 25000,
  finalPrice: 20000,
  purchasedAt: new Date("2026-12-01T15:30:00.000Z"),
  visitDate: "2027-01-04",
};

const boletoTourMismoDiaOtro: Boleto = {
  ...boletoTour,
  id: 5,
  names: "Luis",
  surnames: "Gómez",
};

const boletoSinTour: Boleto = {
  ...boletoTour,
  id: 2,
  tourId: null,
  visitDate: "2027-01-10",
};

const boletoPasado: Boleto = {
  ...boletoTour,
  id: 6,
  visitDate: "2027-01-03",
};

function serialDe(boleto: Boleto): string {
  return generarSerialBoletoConFirmador(
    aMetadatosBoleto(boleto),
    new FirmadorHmac(() => SECRETO),
  );
}

function crearEntorno(
  opciones: {
    boletos?: Boleto[];
    reembolso?: (
      solicitud: { idTransaccion: string; monto: number },
    ) => Promise<ResultadoReembolso>;
    eliminar?: (id: number) => Promise<boolean>;
  } = {},
) {
  let boletos = [
    boletoTour,
    boletoTourMismoDiaOtro,
    boletoSinTour,
    boletoPasado,
  ].map((boleto) => ({ ...boleto }));
  if (opciones.boletos) {
    boletos = opciones.boletos.map((boleto) => ({ ...boleto }));
  }

  const consultaBoletos: BoletosConsulta = {
    obtenerPorId: vi.fn(async (id: number) =>
      boletos.find((boleto) => boleto.id === id) ?? null,
    ),
    buscar: vi.fn(async () => [...boletos]),
  };
  const eliminarPorId = vi.fn(
    async (id: number) =>
      opciones.eliminar
        ? opciones.eliminar(id)
        : (() => {
            const antes = boletos.length;
            boletos = boletos.filter((boleto) => boleto.id !== id);
            return boletos.length < antes;
          })(),
  );
  const boletosCancelacion: BoletosCancelacion = { eliminarPorId };
  const reembolsar = vi.fn(
    async (solicitud: { idTransaccion: string; monto: number }) => {
      if (opciones.reembolso) return opciones.reembolso(solicitud);
      return {
        estado: "refunded" as const,
        idTransaccion: solicitud.idTransaccion,
        monto: solicitud.monto,
      };
    },
  );
  const pasarelaPago: PasarelaPago = {
    cobrar: vi.fn(async () => ({
      estado: "approved" as const,
      idTransaccion: "sim-cobro",
      monto: 0,
    })),
    reembolsar,
  };
  const firmadorSerial = new FirmadorHmac(() => SECRETO);
  const dependencias = {
    consultaBoletos,
    boletosCancelacion,
    pasarelaPago,
    firmadorSerial,
    ahora: AHORA,
  };

  return {
    consultaBoletos,
    eliminarPorId,
    reembolsar,
    visitante: new ServicioCancelarReservaVisitante(dependencias),
    operador: new ServicioCancelarReservaOperador(dependencias),
    contarRestantes: (tourId: number, visitDate: string) =>
      boletos.filter(
        (boleto) =>
          boleto.tourId === tourId && boleto.visitDate === visitDate,
      ).length,
    existe: (id: number) => boletos.some((boleto) => boleto.id === id),
  };
}

const credencialesValidas = {
  modo: "datos" as const,
  boletoId: 4,
  names: " ana ",
  surnames: " PÉREZ ",
};

describe("cancelación de reserva por el visitante", () => {
  it("elimina el boleto, libera cupo y solicita reembolso simulado", async () => {
    const entorno = crearEntorno();

    expect(entorno.contarRestantes(2, HOY)).toBe(2);
    const resultado = await entorno.visitante.ejecutar(credencialesValidas);

    expect(entorno.consultaBoletos.obtenerPorId).toHaveBeenCalledWith(4);
    expect(entorno.reembolsar).toHaveBeenCalledWith({
      idTransaccion: idTransaccionReembolsoBoleto(boletoTour),
      monto: 20000,
    });
    expect(entorno.eliminarPorId).toHaveBeenCalledWith(4);
    expect(resultado).toEqual({
      estado: "cancelada",
      boletoId: 4,
      reembolso: {
        idTransaccion: idTransaccionReembolsoBoleto(boletoTour),
        monto: 20000,
        simulado: true,
      },
    });
    expect(entorno.existe(4)).toBe(false);
    expect(entorno.contarRestantes(2, HOY)).toBe(1);
  });

  it("acepta cancelar el mismo día de la visita", async () => {
    const entorno = crearEntorno();

    const resultado = await entorno.visitante.ejecutar(credencialesValidas);

    expect(resultado.estado).toBe("cancelada");
  });

  it("acredita con serial firmado válido y cancela", async () => {
    const entorno = crearEntorno();

    const resultado = await entorno.visitante.ejecutar({
      modo: "serial",
      serial: `  ${serialDe(boletoTour)}  `,
    });

    expect(resultado.estado).toBe("cancelada");
    expect(entorno.eliminarPorId).toHaveBeenCalledWith(4);
  });

  it("devuelve mensaje genérico con datos incorrectos sin reembolsar ni eliminar", async () => {
    const entorno = crearEntorno();

    const resultado = await entorno.visitante.ejecutar({
      modo: "datos",
      boletoId: 4,
      names: "Luis",
      surnames: "Pérez",
    });

    expect(resultado).toEqual({
      estado: "no_encontrada",
      motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
    });
    expect(entorno.reembolsar).not.toHaveBeenCalled();
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
    expect(entorno.existe(4)).toBe(true);
  });

  it("devuelve mensaje genérico con serial manipulado o inexistente", async () => {
    const entorno = crearEntorno();
    const serial = serialDe(boletoTour);
    const manipulado = `${serial.slice(0, -1)}${
      serial.endsWith("A") ? "B" : "A"
    }`;

    for (const candidato of [
      manipulado,
      "MA-4-firma-falsa",
      "MA-99-inexistente",
      "serial-invalido",
      "",
    ]) {
      const resultado = await entorno.visitante.ejecutar({
        modo: "serial",
        serial: candidato,
      });
      expect(resultado).toEqual({
        estado: "no_encontrada",
        motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
      });
    }
    expect(entorno.reembolsar).not.toHaveBeenCalled();
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
  });

  it("devuelve mensaje genérico si el boleto no existe o el comando es inválido", async () => {
    const entorno = crearEntorno();

    expect(
      await entorno.visitante.ejecutar({
        modo: "datos",
        boletoId: 99,
        names: "Ana",
        surnames: "Pérez",
      }),
    ).toEqual({
      estado: "no_encontrada",
      motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
    });

    for (const comando of [
      null,
      { modo: "otro" },
      { modo: "datos", boletoId: 0, names: "Ana", surnames: "Pérez" },
      { modo: "datos", boletoId: 4, names: " ", surnames: "Pérez" },
    ]) {
      const resultado = await entorno.visitante.ejecutar(
        comando as unknown as Parameters<
          typeof entorno.visitante.ejecutar
        >[0],
      );
      expect(resultado.estado).toBe("no_encontrada");
    }
    expect(entorno.consultaBoletos.obtenerPorId).toHaveBeenCalledTimes(1);
  });

  it("rechaza boletos sin visita guiada", async () => {
    const entorno = crearEntorno();

    const resultado = await entorno.visitante.ejecutar({
      modo: "datos",
      boletoId: 2,
      names: "Ana",
      surnames: "Pérez",
    });

    expect(resultado).toEqual({
      estado: "no_cancelable",
      motivo: "sin_visita_guiada",
      mensaje: MENSAJE_NO_ES_VISITA_GUIADA,
    });
    expect(entorno.reembolsar).not.toHaveBeenCalled();
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
    expect(entorno.existe(2)).toBe(true);
  });

  it("rechaza visitas ya ocurridas", async () => {
    const entorno = crearEntorno();

    const resultado = await entorno.visitante.ejecutar({
      modo: "datos",
      boletoId: 6,
      names: "Ana",
      surnames: "Pérez",
    });

    expect(resultado).toEqual({
      estado: "no_cancelable",
      motivo: "visita_pasada",
      mensaje: MENSAJE_VISITA_YA_OCURRIO,
    });
    expect(entorno.reembolsar).not.toHaveBeenCalled();
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
  });

  it("una segunda cancelación devuelve error controlado sin segundo reembolso", async () => {
    const entorno = crearEntorno();

    const primera = await entorno.visitante.ejecutar(credencialesValidas);
    const segunda = await entorno.visitante.ejecutar(credencialesValidas);

    expect(primera.estado).toBe("cancelada");
    expect(segunda).toEqual({
      estado: "no_encontrada",
      motivo: MENSAJE_BOLETO_NO_ENCONTRADO,
    });
    expect(entorno.reembolsar).toHaveBeenCalledTimes(1);
    expect(entorno.eliminarPorId).toHaveBeenCalledTimes(1);
  });

  it("si el reembolso es rechazado conserva la reserva intacta", async () => {
    const entorno = crearEntorno({
      reembolso: async () => ({
        estado: "rejected",
        motivo: "Pasarela no disponible",
      }),
    });

    const resultado = await entorno.visitante.ejecutar(credencialesValidas);

    expect(resultado).toEqual({
      estado: "reembolso_rechazado",
      motivo: MENSAJE_REEMBOLSO_RECHAZADO,
    });
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
    expect(entorno.existe(4)).toBe(true);
    expect(entorno.contarRestantes(2, HOY)).toBe(2);
  });

  it("si la pasarela lanza al reembolsar conserva la reserva intacta", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const entorno = crearEntorno({
      reembolso: async () => {
        throw new Error("fallo de red");
      },
    });

    const resultado = await entorno.visitante.ejecutar(credencialesValidas);

    expect(resultado).toEqual({
      estado: "reembolso_rechazado",
      motivo: MENSAJE_REEMBOLSO_RECHAZADO,
    });
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
    expect(entorno.existe(4)).toBe(true);
    errorSpy.mockRestore();
  });

  it("si falla la eliminación tras el reembolso informa sin ocultar el hecho", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const entorno = crearEntorno({
      eliminar: async () => {
        throw new Error("conexión perdida");
      },
    });

    const resultado = await entorno.visitante.ejecutar(credencialesValidas);

    expect(resultado).toEqual({
      estado: "error_persistencia",
      motivo: MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO,
    });
    expect(entorno.reembolsar).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });

  it("si la eliminación devuelve false tras el reembolso informa error controlado", async () => {
    const entorno = crearEntorno({ eliminar: async () => false });

    const resultado = await entorno.visitante.ejecutar(credencialesValidas);

    expect(resultado).toEqual({
      estado: "error_persistencia",
      motivo: MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO,
    });
    expect(entorno.reembolsar).toHaveBeenCalledTimes(1);
  });
});

describe("cancelación de reserva por el operador", () => {
  it("cancela una reserva existente con visita futura", async () => {
    const entorno = crearEntorno();

    const resultado = await entorno.operador.ejecutar({ boletoId: 4 });

    expect(resultado).toEqual({
      estado: "cancelada",
      boletoId: 4,
      reembolso: {
        idTransaccion: idTransaccionReembolsoBoleto(boletoTour),
        monto: 20000,
        simulado: true,
      },
    });
    expect(entorno.eliminarPorId).toHaveBeenCalledWith(4);
    expect(entorno.contarRestantes(2, HOY)).toBe(1);
  });

  it("devuelve error controlado si la reserva no existe o el id es inválido", async () => {
    const entorno = crearEntorno();

    for (const comando of [
      { boletoId: 99 },
      { boletoId: 0 },
      { boletoId: -1 },
      { boletoId: 1.5 },
      null,
    ]) {
      const resultado = await entorno.operador.ejecutar(
        comando as unknown as Parameters<typeof entorno.operador.ejecutar>[0],
      );
      expect(resultado).toEqual({
        estado: "no_encontrada",
        motivo: MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
      });
    }
    expect(entorno.reembolsar).not.toHaveBeenCalled();
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
  });

  it("rechaza boletos sin visita guiada y visitas pasadas", async () => {
    const entorno = crearEntorno();

    expect(await entorno.operador.ejecutar({ boletoId: 2 })).toEqual({
      estado: "no_cancelable",
      motivo: "sin_visita_guiada",
      mensaje: MENSAJE_NO_ES_VISITA_GUIADA,
    });
    expect(await entorno.operador.ejecutar({ boletoId: 6 })).toEqual({
      estado: "no_cancelable",
      motivo: "visita_pasada",
      mensaje: MENSAJE_VISITA_YA_OCURRIO,
    });
    expect(entorno.eliminarPorId).not.toHaveBeenCalled();
  });

  it("una segunda cancelación del operador es controlada", async () => {
    const entorno = crearEntorno();

    expect((await entorno.operador.ejecutar({ boletoId: 4 })).estado).toBe(
      "cancelada",
    );
    expect(await entorno.operador.ejecutar({ boletoId: 4 })).toEqual({
      estado: "no_encontrada",
      motivo: MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR,
    });
    expect(entorno.reembolsar).toHaveBeenCalledTimes(1);
  });
});
