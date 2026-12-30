// Tipos de frontera entre la consulta de boleto (cliente) y la Server Action pública.
import type {
  BoletoDetalleDTO,
  ComandoConsultaBoletoVisitante,
  ReembolsoCancelacionDTO,
} from "@/modules/ventas/application";

export type ModoConsultaBoletoUI = "datos" | "serial";

export type BoletoDetalleConsultaUI = BoletoDetalleDTO & { qrDataUrl: string };

export type RespuestaConsultaBoletoUI =
  | { estado: "encontrado"; boleto: BoletoDetalleConsultaUI }
  | { estado: "no_encontrado"; motivo: string }
  | { estado: "error"; motivo: string };

export type AccionConsultarBoleto = (
  datos: unknown,
) => Promise<RespuestaConsultaBoletoUI>;

export type CredencialesCancelacionUI = ComandoConsultaBoletoVisitante;

export type RespuestaCancelacionReservaUI =
  | {
      estado: "cancelada";
      boletoId: number;
      reembolso: ReembolsoCancelacionDTO;
    }
  | { estado: "error"; motivo: string };

export type AccionCancelarReserva = (
  datos: unknown,
) => Promise<RespuestaCancelacionReservaUI>;
