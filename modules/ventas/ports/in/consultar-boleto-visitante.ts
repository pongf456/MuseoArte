import type {
  ComandoConsultaBoletoVisitante,
  ResultadoConsultaBoletoVisitante,
} from "../../application/dto";

// Puerto de entrada: consulta de un boleto por datos del visitante o por serial firmado.
export interface ConsultarBoletoVisitante {
  ejecutar(
    comando: ComandoConsultaBoletoVisitante,
  ): Promise<ResultadoConsultaBoletoVisitante>;
}
