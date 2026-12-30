// Tipos de frontera entre el asistente de compra (cliente) y la Server Action.
import type { ExposicionVenta } from "@/modules/ventas/domain";
import type { TipoEntrada } from "@/modules/ventas/domain";

export type OpcionesCompraEntrada = {
  exposiciones: ExposicionVenta[];
  tiposEntrada: TipoEntrada[];
};

export type BoletoConfirmacionUI = {
  id: number;
  serial: string;
  names: string;
  surnames: string;
  visitDate: string;
  unitPrice: number;
  finalPrice: number;
  qrDataUrl: string;
};

export type RespuestaCompraUI =
  | {
      estado: "confirmada";
      boletos: BoletoConfirmacionUI[];
      total: number;
      idTransaccion: string;
    }
  | {
      estado: "rechazada";
      codigo: "validacion" | "exposicion_no_disponible" | "pago_rechazado";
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

export type AccionComprarEntrada = (comando: {
  exhibitionId: number;
  ticketTypeId: number;
  visitDate: string;
  visitantes: { names: string; surnames: string }[];
  resultadoPagoForzado?: "aprobado" | "rechazado";
}) => Promise<RespuestaCompraUI>;
