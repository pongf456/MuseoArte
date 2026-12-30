import type { ComandoReservaVisitaGuiada } from "@/modules/ventas/application";
import type { ExposicionVenta, TipoEntrada } from "@/modules/ventas/domain";

export type IdiomaVisitaUI = {
  id: number;
  tag: string;
};

export type OpcionesVisitaGuiadaTaquillaUI = {
  exposiciones: ExposicionVenta[];
  tiposEntrada: TipoEntrada[];
  idiomas: IdiomaVisitaUI[];
};

export type TourDisponibleTaquillaUI = {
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

export type TourConfirmacionTaquillaUI = {
  id: number;
  guia: { id: number; names: string; surnames: string };
  horario: {
    id: number;
    day: number;
    startTime: string;
    endTime: string;
  };
  idioma: IdiomaVisitaUI;
};

export type BoletoReservaTaquillaUI = {
  id: number;
  serial: string;
  names: string;
  surnames: string;
  visitDate: string;
  unitPrice: number;
  finalPrice: number;
  qrDataUrl: string;
};

export type RespuestaToursTaquillaUI =
  | { estado: "ok"; tours: TourDisponibleTaquillaUI[] }
  | { estado: "error"; motivo: string };

export type RespuestaReservaTaquillaUI =
  | {
      estado: "confirmada";
      boletos: BoletoReservaTaquillaUI[];
      total: number;
      idTransaccion: string;
      tour: TourConfirmacionTaquillaUI;
    }
  | {
      estado: "rechazada";
      codigo:
        | "validacion"
        | "sin_permiso"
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

export type AccionConsultarToursTaquilla = (consulta: {
  visitDate: string;
  languageId: number;
}) => Promise<RespuestaToursTaquillaUI>;

export type AccionReservarVisitaTaquilla = (
  comando: ComandoReservaVisitaGuiada,
) => Promise<RespuestaReservaTaquillaUI>;
