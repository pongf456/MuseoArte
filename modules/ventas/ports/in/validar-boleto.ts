import type {
  ComandoValidarBoleto,
  ResultadoValidacionBoleto,
} from "../../application/dto";

// Puerto de entrada: validación de autenticidad y coincidencia de un boleto.
export interface ValidarBoleto {
  ejecutar(
    comando: ComandoValidarBoleto,
  ): Promise<ResultadoValidacionBoleto>;
}
