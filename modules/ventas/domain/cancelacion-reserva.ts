// Reglas de cancelación de reservas de visita guiada (US-016).
import { esFechaISOValida, type Boleto } from "./compra-entrada";

export const ZONA_HORARIA_MUSEO = "America/Bogota";

export const MENSAJE_NO_ES_VISITA_GUIADA =
  "Este boleto no corresponde a una reserva de visita guiada y no se puede cancelar.";
export const MENSAJE_VISITA_YA_OCURRIO =
  "Esta visita guiada ya ocurrió y no se puede cancelar.";
export const MENSAJE_RESERVA_NO_ENCONTRADA_OPERADOR =
  "No encontramos la reserva solicitada.";
export const MENSAJE_REEMBOLSO_RECHAZADO =
  "No pudimos completar el reembolso simulado. La reserva no se canceló y se conserva intacta.";
export const MENSAJE_ERROR_CANCELACION =
  "No pudimos cancelar la reserva en este momento. Inténtalo de nuevo.";
export const MENSAJE_ERROR_ELIMINACION_TRAS_REEMBOLSO =
  "El reembolso simulado fue aprobado, pero no se pudo eliminar la reserva. Contacta al museo.";

const formateadorFechaMuseo = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_HORARIA_MUSEO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Fecha actual `YYYY-MM-DD` en la zona horaria del museo. */
export function fechaHoyMuseo(ahora: Date = new Date()): string {
  if (!(ahora instanceof Date) || Number.isNaN(ahora.getTime())) {
    throw new Error("Instante inválido para calcular la fecha actual del museo");
  }
  const partes = formateadorFechaMuseo.formatToParts(ahora);
  const valor = (tipo: Intl.DateTimeFormatPartTypes) =>
    partes.find((parte) => parte.type === tipo)?.value ?? "";
  const anio = valor("year");
  const mes = valor("month");
  const dia = valor("day");
  const fecha = `${anio}-${mes}-${dia}`;
  if (!esFechaISOValida(fecha)) {
    throw new Error("No se pudo calcular la fecha actual del museo");
  }
  return fecha;
}

export type MotivoCancelacionNoPermitida =
  | "sin_visita_guiada"
  | "visita_pasada";

export type EvaluacionCancelacionVisitaGuiada =
  | { cancelable: true }
  | {
      cancelable: false;
      motivo: MotivoCancelacionNoPermitida;
      mensaje: string;
    };

/**
 * Una reserva de visita guiada es cancelable si el boleto tiene `tour_id`
 * y la fecha de visita no ha pasado (`visit_date >= hoy`).
 */
export function evaluarCancelacionVisitaGuiada(
  boleto: Pick<Boleto, "tourId" | "visitDate">,
  hoy: string,
): EvaluacionCancelacionVisitaGuiada {
  if (!esFechaISOValida(hoy)) {
    throw new Error("Fecha actual inválida para evaluar la cancelación");
  }
  if (!esFechaISOValida(boleto.visitDate)) {
    throw new Error("Fecha de visita inválida para evaluar la cancelación");
  }
  if (boleto.tourId === null) {
    return {
      cancelable: false,
      motivo: "sin_visita_guiada",
      mensaje: MENSAJE_NO_ES_VISITA_GUIADA,
    };
  }
  if (boleto.visitDate < hoy) {
    return {
      cancelable: false,
      motivo: "visita_pasada",
      mensaje: MENSAJE_VISITA_YA_OCURRIO,
    };
  }
  return { cancelable: true };
}

/** Identificador sintético de transacción para el reembolso simulado (no hay pago persistido). */
export function idTransaccionReembolsoBoleto(
  boleto: Pick<Boleto, "id" | "purchasedAt">,
): string {
  return `boleto-${boleto.id}-${boleto.purchasedAt.getTime()}`;
}
