import type {
  BoletoDetalleDTO,
  ReembolsoCancelacionDTO,
} from "@/modules/ventas/application";

export type BoletoDetalleAdminUI = BoletoDetalleDTO & { qrDataUrl: string };

export type ResultadoDetalleBoletoOperadorUI =
  | { ok: true; boleto: BoletoDetalleAdminUI }
  | {
      ok: false;
      codigo: "sin_permiso" | "no_encontrado" | "error";
      mensaje: string;
    };

export type ResultadoCancelarReservaOperadorUI =
  | {
      ok: true;
      boletoId: number;
      reembolso: ReembolsoCancelacionDTO;
    }
  | {
      ok: false;
      codigo: "sin_permiso" | "no_encontrado" | "no_cancelable" | "error";
      mensaje: string;
    };
