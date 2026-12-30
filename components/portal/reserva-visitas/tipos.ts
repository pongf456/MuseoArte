// Tipos de frontera entre el asistente de reserva (cliente) y las Server Actions.
import type { TipoEntrada } from "@/modules/ventas/domain";
import type { ExposicionVenta } from "@/modules/ventas/domain";

export type IdiomaReservaUI = {
  id: number;
  tag: string;
};

export type OpcionesReservaVisitasUI = {
  exposiciones: ExposicionVenta[];
  tiposEntrada: TipoEntrada[];
  idiomas: IdiomaReservaUI[];
};

export type TourDisponibleUI = {
  id: number;
  guia: { id: number; names: string; surnames: string };
  horario: {
    id: number;
    day: number;
    startTime: string;
    endTime: string;
  };
  maxCapacity: number;
  cupoOcupado: number;
  cupoRestante: number;
};

export type TourConfirmacionUI = {
  id: number;
  guia: { id: number; names: string; surnames: string };
  horario: {
    id: number;
    day: number;
    startTime: string;
    endTime: string;
  };
  idioma: IdiomaReservaUI;
};

export type BoletoReservaConfirmacionUI = {
  id: number;
  serial: string;
  names: string;
  surnames: string;
  visitDate: string;
  unitPrice: number;
  finalPrice: number;
  qrDataUrl: string;
};

export type RespuestaReservaUI =
  | {
      estado: "confirmada";
      boletos: BoletoReservaConfirmacionUI[];
      total: number;
      idTransaccion: string;
      tour: TourConfirmacionUI;
    }
  | {
      estado: "rechazada";
      codigo:
        | "validacion"
        | "exposicion_no_disponible"
        | "tour_no_disponible"
        | "idioma_no_disponible"
        | "horario_no_coincide"
        | "cupo_insuficiente"
        | "pago_rechazado";
      motivo: string;
    }
  | {
      estado: "error_persistencia";
      motivo: string;
      reembolsado: boolean;
    }
  | {
      estado: "error";
      motivo: string;
    };

export type RespuestaToursUI =
  | { estado: "ok"; tours: TourDisponibleUI[] }
  | { estado: "error"; motivo: string };

export type AccionConsultarTours = (consulta: {
  visitDate: string;
  languageId: number;
}) => Promise<RespuestaToursUI>;

export type AccionReservarVisita = (comando: {
  exhibitionId: number;
  ticketTypeId: number;
  tourId: number;
  languageId: number;
  visitDate: string;
  visitantes: { names: string; surnames: string }[];
  resultadoPagoForzado?: "aprobado" | "rechazado";
}) => Promise<RespuestaReservaUI>;
