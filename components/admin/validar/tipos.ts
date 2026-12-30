import type {
  BoletoValidadoDTO,
  ComandoValidarBoleto,
} from "@/modules/ventas/application";

export type ResultadoValidarBoletoUI =
  | { estado: "valido"; boleto: BoletoValidadoDTO }
  | { estado: "invalido"; mensaje: string }
  | { estado: "rechazada"; codigo: "sin_permiso"; motivo: string }
  | { estado: "error"; motivo: string };

export type AccionValidarBoleto = (
  comando: ComandoValidarBoleto,
) => Promise<ResultadoValidarBoletoUI>;
