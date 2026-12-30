import type { ComandoCompraEntrada } from "@/modules/ventas/application";

export type BoletoConfirmacionTaquillaUI = {
  id: number;
  serial: string;
  names: string;
  surnames: string;
  visitDate: string;
  unitPrice: number;
  finalPrice: number;
  qrDataUrl: string;
};

export type RespuestaTaquillaUI =
  | {
      estado: "confirmada";
      boletos: BoletoConfirmacionTaquillaUI[];
      total: number;
      idTransaccion: string;
    }
  | {
      estado: "rechazada";
      codigo:
        | "validacion"
        | "sin_permiso"
        | "exposicion_no_disponible"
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

export type AccionVenderEntradaTaquilla = (
  comando: ComandoCompraEntrada,
) => Promise<RespuestaTaquillaUI>;
