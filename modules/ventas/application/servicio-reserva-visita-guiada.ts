import {
  CANTIDAD_MAXIMA_ENTRADAS,
  esExposicionVendible,
  esFechaISOValida,
  esIdPositivo,
  normalizarVisitante,
  validarVisitante,
  type NuevoBoleto,
} from "../domain/compra-entrada";
import {
  calcularPrecioEntrada,
  redondearImporte,
  validarTipoEntrada,
} from "../domain/precio-entrada";
import {
  ErrorCupoInsuficiente,
  MENSAJE_CUPO_AGOTADO,
  MENSAJE_HORARIO_NO_COINCIDE,
  MENSAJE_IDIOMA_NO_DISPONIBLE,
  MENSAJE_TOUR_NO_DISPONIBLE,
  calcularCupoRestanteTour,
  esTourReservaValido,
  guiaDominaIdioma,
  horarioCoincideConFecha,
  validarCantidadReserva,
} from "../domain/reserva-visita-guiada";
import type { BoletosVisitaGuiada } from "../ports/out/boletos-visita-guiada";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { PasarelaPago } from "../ports/out/pasarela-pago";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import type { ReservarVisitaGuiada } from "../ports/in/reservar-visita-guiada";
import type {
  BoletoVisitaGuiadaEmitido,
  ComandoReservaVisitaGuiada,
  ResultadoReservaVisitaGuiada,
} from "./dto";
import { generarSerialBoletoConFirmador } from "./serial-boleto";

export interface DependenciasServicioReservaVisitaGuiada {
  consultaExposiciones: ConsultaExposiciones;
  tiposEntrada: TiposEntrada;
  consultaTours: ConsultaToursReserva;
  boletosVisitaGuiada: BoletosVisitaGuiada;
  pasarelaPago: PasarelaPago;
  firmadorSerial: FirmadorSerial;
  ahora?: () => Date;
}

export class ServicioReservaVisitaGuiada implements ReservarVisitaGuiada {
  constructor(
    private readonly dependencias: DependenciasServicioReservaVisitaGuiada,
  ) {}

  async ejecutar(
    comando: ComandoReservaVisitaGuiada,
  ): Promise<ResultadoReservaVisitaGuiada> {
    const validacion = validarComando(comando);
    if (!validacion.ok) {
      return {
        estado: "rechazada",
        codigo: "validacion",
        motivo: validacion.motivo,
      };
    }

    const {
      exhibitionId,
      ticketTypeId,
      tourId,
      languageId,
      visitDate,
      visitantes,
      resultadoPagoForzado,
    } = validacion.datos;
    const {
      consultaExposiciones,
      tiposEntrada,
      consultaTours,
      boletosVisitaGuiada,
      pasarelaPago,
      firmadorSerial,
    } = this.dependencias;
    const ahora = this.dependencias.ahora ?? (() => new Date());

    const exposicion = await consultaExposiciones.obtenerParaCompra(exhibitionId);
    if (!exposicion || !esExposicionVendible(exposicion, visitDate)) {
      return {
        estado: "rechazada",
        codigo: "exposicion_no_disponible",
        motivo:
          "La exposición seleccionada no existe o no está disponible para la fecha elegida.",
      };
    }

    const tipoEntrada = await tiposEntrada.obtenerPorId(ticketTypeId);
    if (!tipoEntrada) {
      return {
        estado: "rechazada",
        codigo: "validacion",
        motivo: "El tipo de entrada seleccionado no existe.",
      };
    }
    try {
      validarTipoEntrada(tipoEntrada);
    } catch {
      return {
        estado: "rechazada",
        codigo: "validacion",
        motivo: "El tipo de entrada seleccionado no es válido.",
      };
    }

    const tour = await consultaTours.obtenerTourReserva({
      tourId,
      visitDate,
    });
    if (!tour || !esTourReservaValido(tour)) {
      return {
        estado: "rechazada",
        codigo: "tour_no_disponible",
        motivo: MENSAJE_TOUR_NO_DISPONIBLE,
      };
    }
    if (!guiaDominaIdioma(tour, languageId)) {
      return {
        estado: "rechazada",
        codigo: "idioma_no_disponible",
        motivo: MENSAJE_IDIOMA_NO_DISPONIBLE,
      };
    }
    if (!horarioCoincideConFecha(tour, visitDate)) {
      return {
        estado: "rechazada",
        codigo: "horario_no_coincide",
        motivo: MENSAJE_HORARIO_NO_COINCIDE,
      };
    }

    const cupoRestante = calcularCupoRestanteTour(
      tour.maxCapacity,
      tour.cupoOcupado,
    );
    if (cupoRestante <= 0) {
      return {
        estado: "rechazada",
        codigo: "cupo_insuficiente",
        motivo: MENSAJE_CUPO_AGOTADO,
      };
    }
    const errorCantidad = validarCantidadReserva(
      visitantes.length,
      cupoRestante,
    );
    if (errorCantidad) {
      return {
        estado: "rechazada",
        codigo: "cupo_insuficiente",
        motivo: errorCantidad,
      };
    }

    const idioma = tour.idiomas.find((item) => item.id === languageId);
    if (!idioma) {
      return {
        estado: "rechazada",
        codigo: "idioma_no_disponible",
        motivo: MENSAJE_IDIOMA_NO_DISPONIBLE,
      };
    }

    const precio = calcularPrecioEntrada(
      exposicion.ticketPrice,
      tipoEntrada.discountPercentage,
    );
    const total = redondearImporte(precio.final * visitantes.length);

    let pago;
    try {
      pago = await pasarelaPago.cobrar({
        monto: total,
        resultadoForzado: resultadoPagoForzado,
      });
    } catch (error) {
      console.error("La pasarela de pago falló al cobrar la reserva", error);
      return {
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "No pudimos procesar el pago. No se guardó ningún boleto; inténtalo de nuevo.",
      };
    }
    if (pago.estado === "rejected") {
      return {
        estado: "rechazada",
        codigo: "pago_rechazado",
        motivo:
          "El pago fue rechazado. No se guardó ningún boleto; puedes intentarlo de nuevo.",
      };
    }

    const purchasedAt = ahora();
    const nuevos: NuevoBoleto[] = visitantes.map((visitante) => ({
      exhibitionId: exposicion.id,
      ticketTypeId: tipoEntrada.id,
      tourId: tour.id,
      names: visitante.names,
      surnames: visitante.surnames,
      unitPrice: precio.unitario,
      finalPrice: precio.final,
      purchasedAt,
      visitDate,
    }));

    let guardados;
    try {
      guardados = await boletosVisitaGuiada.guardarVariosConCupo(nuevos, {
        tourId: tour.id,
        visitDate,
        maxCapacity: tour.maxCapacity,
      });
      if (!Array.isArray(guardados) || guardados.length !== nuevos.length) {
        throw new Error("La persistencia no devolvió todos los boletos");
      }
    } catch (error) {
      if (error instanceof ErrorCupoInsuficiente) {
        const reembolsado = await reembolsarPago(pasarelaPago, pago);
        return {
          estado: "rechazada",
          codigo: "cupo_insuficiente",
          motivo: reembolsado
            ? `${error.message} El pago simulado fue reembolsado; no se emitió ningún boleto.`
            : `${error.message} No se emitió ningún boleto.`,
        };
      }
      console.error(
        "Falló la persistencia de boletos de visita guiada tras cobro aprobado",
        error,
      );
      const reembolsado = await reembolsarPago(pasarelaPago, pago);
      return {
        estado: "error_persistencia",
        motivo: reembolsado
          ? "No se pudo guardar la reserva. El pago simulado fue reembolsado; no se emitió ningún boleto."
          : "No se pudo guardar la reserva ni completar el reembolso simulado. No se emitió ningún boleto.",
        reembolsado,
      };
    }

    const boletosEmitidos: BoletoVisitaGuiadaEmitido[] = guardados.map(
      (boleto) => ({
        id: boleto.id,
        serial: generarSerialBoletoConFirmador(
          {
            id: boleto.id,
            names: boleto.names,
            surnames: boleto.surnames,
            exhibition_id: boleto.exhibitionId,
            ticket_type_id: boleto.ticketTypeId,
            tour_id: tour.id,
            visit_date: boleto.visitDate,
            purchased_at: boleto.purchasedAt,
          },
          firmadorSerial,
        ),
        names: boleto.names,
        surnames: boleto.surnames,
        exhibitionId: boleto.exhibitionId,
        ticketTypeId: boleto.ticketTypeId,
        tourId: boleto.tourId ?? tour.id,
        unitPrice: boleto.unitPrice,
        finalPrice: boleto.finalPrice,
        purchasedAt: boleto.purchasedAt.toISOString(),
        visitDate: boleto.visitDate,
      }),
    );

    return {
      estado: "confirmada",
      boletos: boletosEmitidos,
      total,
      pago: { idTransaccion: pago.idTransaccion, monto: pago.monto },
      tour: {
        id: tour.id,
        guia: {
          id: tour.guia.id,
          names: tour.guia.names,
          surnames: tour.guia.surnames,
        },
        horario: {
          id: tour.horario.id,
          day: tour.horario.day,
          startTime: tour.horario.startTime,
          endTime: tour.horario.endTime,
        },
        idioma,
      },
    };
  }
}

async function reembolsarPago(
  pasarelaPago: PasarelaPago,
  pago: { idTransaccion: string; monto: number },
): Promise<boolean> {
  try {
    const reembolso = await pasarelaPago.reembolsar({
      idTransaccion: pago.idTransaccion,
      monto: pago.monto,
    });
    return reembolso.estado === "refunded";
  } catch (errorReembolso) {
    console.error("Falló el reembolso simulado de compensación", errorReembolso);
    return false;
  }
}

type ResultadoValidacionComando =
  | {
      ok: true;
      datos: Omit<ComandoReservaVisitaGuiada, "visitantes"> & {
        visitantes: ComandoReservaVisitaGuiada["visitantes"];
      };
    }
  | { ok: false; motivo: string };

function validarComando(
  comando: ComandoReservaVisitaGuiada,
): ResultadoValidacionComando {
  if (!comando || typeof comando !== "object") {
    return { ok: false, motivo: "Los datos de la reserva son inválidos." };
  }
  if (!esIdPositivo(comando.exhibitionId)) {
    return { ok: false, motivo: "Selecciona una exposición válida." };
  }
  if (!esIdPositivo(comando.ticketTypeId)) {
    return { ok: false, motivo: "Selecciona un tipo de entrada válido." };
  }
  if (!esIdPositivo(comando.tourId)) {
    return { ok: false, motivo: "Selecciona un tour disponible." };
  }
  if (!esIdPositivo(comando.languageId)) {
    return { ok: false, motivo: "Selecciona un idioma válido." };
  }
  if (!esFechaISOValida(comando.visitDate)) {
    return { ok: false, motivo: "Selecciona una fecha de visita válida." };
  }
  if (!Array.isArray(comando.visitantes)) {
    return { ok: false, motivo: "Los visitantes de la reserva son inválidos." };
  }
  if (
    comando.visitantes.length < 1 ||
    comando.visitantes.length > CANTIDAD_MAXIMA_ENTRADAS
  ) {
    return {
      ok: false,
      motivo: `La reserva debe incluir entre 1 y ${CANTIDAD_MAXIMA_ENTRADAS} visitantes.`,
    };
  }
  if (
    comando.resultadoPagoForzado !== undefined &&
    comando.resultadoPagoForzado !== "aprobado" &&
    comando.resultadoPagoForzado !== "rechazado"
  ) {
    return { ok: false, motivo: "El resultado del pago simulado es inválido." };
  }

  const visitantes = [];
  for (const visitante of comando.visitantes) {
    if (!validarVisitante(visitante)) {
      return {
        ok: false,
        motivo:
          "Cada visitante requiere nombres y apellidos de hasta 100 caracteres.",
      };
    }
    visitantes.push(normalizarVisitante(visitante));
  }

  return {
    ok: true,
    datos: {
      exhibitionId: comando.exhibitionId,
      ticketTypeId: comando.ticketTypeId,
      tourId: comando.tourId,
      languageId: comando.languageId,
      visitDate: comando.visitDate,
      visitantes,
      resultadoPagoForzado: comando.resultadoPagoForzado,
    },
  };
}
