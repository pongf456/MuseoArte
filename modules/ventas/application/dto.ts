import type { ExposicionVenta } from "../domain/compra-entrada";
import type { TipoEntrada } from "../domain/precio-entrada";

// DTO de frontera para solicitar un cobro a la pasarela de pago.
export interface SolicitudCobro {
  /** Monto a cobrar en la unidad monetaria del sistema. No admite valores negativos. */
  monto: number;
  /**
   * Parámetro de prueba para forzar el resultado en el simulador.
   * La interfaz de compra/reserva lo usa para demostrar aprobación y rechazo.
   * No incluye datos de tarjeta ni información bancaria.
   */
  resultadoForzado?: "aprobado" | "rechazado";
}

// Resultado de un cobro. Unión discriminada por `estado`.
export type ResultadoPago =
  | {
      estado: "approved";
      idTransaccion: string;
      monto: number;
    }
  | {
      estado: "rejected";
      motivo: string;
      codigo?: "validacion" | "forzado";
    };

// Datos necesarios para compensar un cobro aprobado.
export interface SolicitudReembolso {
  idTransaccion: string;
  monto: number;
}

// Resultado de un reembolso simulado.
export type ResultadoReembolso =
  | {
      estado: "refunded";
      idTransaccion: string;
      monto: number;
    }
  | {
      estado: "rejected";
      motivo: string;
    };

// --- Compra de entradas en línea (UI-P04 / UI-P06) ---

export interface VisitanteCompra {
  names: string;
  surnames: string;
}

/** Comando de frontera para comprar N entradas de una exposición. */
export interface ComandoCompraEntrada {
  exhibitionId: number;
  ticketTypeId: number;
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string;
  /** Un visitante por boleto emitido. */
  visitantes: VisitanteCompra[];
  /** Solo para el simulador de pago: fuerza aprobación o rechazo. */
  resultadoPagoForzado?: "aprobado" | "rechazado";
}

export interface BoletoEmitido {
  id: number;
  serial: string;
  names: string;
  surnames: string;
  exhibitionId: number;
  ticketTypeId: number;
  tourId: null;
  unitPrice: number;
  finalPrice: number;
  /** ISO 8601 UTC. */
  purchasedAt: string;
  /** `YYYY-MM-DD`. */
  visitDate: string;
}

export type CodigoRechazoCompra =
  | "validacion"
  | "exposicion_no_disponible"
  | "pago_rechazado";

export type ResultadoCompra =
  | {
      estado: "confirmada";
      boletos: BoletoEmitido[];
      total: number;
      pago: { idTransaccion: string; monto: number };
    }
  | {
      estado: "rechazada";
      codigo: CodigoRechazoCompra;
      motivo: string;
    }
  | {
      estado: "error_persistencia";
      motivo: string;
      reembolsado: boolean;
    };

// --- Reserva de visita guiada en línea (UI-P05 / UI-P06) ---

export interface IdiomaReservaDTO {
  id: number;
  tag: string;
}

export interface TourReservableDTO {
  id: number;
  guia: { id: number; names: string; surnames: string };
  horario: {
    id: number;
    /** Día ISO: 1 lunes … 7 domingo. */
    day: number;
    startTime: string;
    endTime: string;
  };
  maxCapacity: number;
  cupoOcupado: number;
  cupoRestante: number;
}

/** Comando de frontera para reservar N entradas de una visita guiada. */
export interface ComandoReservaVisitaGuiada {
  exhibitionId: number;
  ticketTypeId: number;
  tourId: number;
  languageId: number;
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string;
  visitantes: VisitanteCompra[];
  resultadoPagoForzado?: "aprobado" | "rechazado";
}

export interface DatosTourConfirmado {
  id: number;
  guia: { id: number; names: string; surnames: string };
  horario: {
    id: number;
    day: number;
    startTime: string;
    endTime: string;
  };
  idioma: IdiomaReservaDTO;
}

export interface BoletoVisitaGuiadaEmitido {
  id: number;
  serial: string;
  names: string;
  surnames: string;
  exhibitionId: number;
  ticketTypeId: number;
  tourId: number;
  unitPrice: number;
  finalPrice: number;
  /** ISO 8601 UTC. */
  purchasedAt: string;
  /** `YYYY-MM-DD`. */
  visitDate: string;
}

export type CodigoRechazoReserva =
  | "validacion"
  | "exposicion_no_disponible"
  | "tour_no_disponible"
  | "idioma_no_disponible"
  | "horario_no_coincide"
  | "cupo_insuficiente"
  | "pago_rechazado";

export type ResultadoReservaVisitaGuiada =
  | {
      estado: "confirmada";
      boletos: BoletoVisitaGuiadaEmitido[];
      total: number;
      pago: { idTransaccion: string; monto: number };
      tour: DatosTourConfirmado;
    }
  | {
      estado: "rechazada";
      codigo: CodigoRechazoReserva;
      motivo: string;
    }
  | {
      estado: "error_persistencia";
      motivo: string;
      reembolsado: boolean;
    };

/** Opciones iniciales del asistente de reserva (exposiciones, entradas e idiomas). */
export interface OpcionesReservaVisitaGuiada {
  exposiciones: ExposicionVenta[];
  tiposEntrada: TipoEntrada[];
  idiomas: IdiomaReservaDTO[];
}

/** Resultado de consultar tours reservables para una fecha e idioma. */
export type ResultadoConsultaToursReserva =
  | { estado: "ok"; tours: TourReservableDTO[] }
  | { estado: "rechazada"; codigo: "validacion"; motivo: string }
  | { estado: "error"; motivo: string };

// --- Consulta de boletos (US-015 / UI-P07 / UI-A04) ---

/** Comando de frontera para consultar un boleto: por datos del visitante o por serial. */
export type ComandoConsultaBoletoVisitante =
  | {
      modo: "datos";
      boletoId: number;
      names: string;
      surnames: string;
    }
  | {
      modo: "serial";
      serial: string;
    };

export interface ExhibicionBoletoDTO {
  id: number;
  title: string;
}

export interface TipoEntradaBoletoDTO {
  id: number;
  tag: string;
  discountPercentage: number;
}

export interface DetalleTourBoletoDTO {
  id: number;
  guia: { id: number; names: string; surnames: string };
  horario: {
    id: number;
    day: number;
    startTime: string;
    endTime: string;
  };
}

/** Resumen de boleto para el listado del operador. */
export interface BoletoResumenDTO {
  id: number;
  names: string;
  surnames: string;
  exhibition: ExhibicionBoletoDTO;
  ticketType: TipoEntradaBoletoDTO;
  tourId: number | null;
  unitPrice: number;
  finalPrice: number;
  /** `YYYY-MM-DD`. */
  visitDate: string;
  /** ISO 8601 UTC. */
  purchasedAt: string;
  incluyeVisitaGuiada: boolean;
}

/** Detalle completo de un boleto con serial firmado y datos del tour si aplica. */
export interface BoletoDetalleDTO extends BoletoResumenDTO {
  serial: string;
  tour: DetalleTourBoletoDTO | null;
}

export type ResultadoConsultaBoletoVisitante =
  | { estado: "encontrado"; boleto: BoletoDetalleDTO }
  | { estado: "no_encontrado"; motivo: string };

// --- Validación de boleto en taquilla (US-019 / UI-A08) ---

/** Misma entrada que la consulta del visitante: datos del visitante o serial firmado. */
export type ComandoValidarBoleto = ComandoConsultaBoletoVisitante;

export interface BoletoValidadoDTO {
  id: number;
  names: string;
  surnames: string;
  exhibition: ExhibicionBoletoDTO;
  ticketType: TipoEntradaBoletoDTO;
  /** `YYYY-MM-DD`. */
  visitDate: string;
  tour: DetalleTourBoletoDTO | null;
  /** Serial verificado por QR; null cuando la validación fue manual. */
  serial: string | null;
}

export type ResultadoValidacionBoleto =
  | { estado: "valido"; boleto: BoletoValidadoDTO }
  | { estado: "invalido" };

// --- Cancelación de reserva de visita guiada (US-016) ---

/** Comando para cancelar una reserva: el visitante se acredita como en la consulta. */
export type ComandoCancelarReservaVisitante = ComandoConsultaBoletoVisitante;

export interface ComandoCancelarReservaOperador {
  boletoId: number;
}

export interface ReembolsoCancelacionDTO {
  idTransaccion: string;
  monto: number;
  simulado: true;
}

export type ResultadoCancelacionReserva =
  | {
      estado: "cancelada";
      boletoId: number;
      reembolso: ReembolsoCancelacionDTO;
    }
  | { estado: "no_encontrada"; motivo: string }
  | {
      estado: "no_cancelable";
      motivo: "sin_visita_guiada" | "visita_pasada";
      mensaje: string;
    }
  | { estado: "reembolso_rechazado"; motivo: string }
  | { estado: "error_persistencia"; motivo: string };
