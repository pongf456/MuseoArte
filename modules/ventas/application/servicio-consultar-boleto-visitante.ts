import { MENSAJE_BOLETO_NO_ENCONTRADO } from "../domain/consulta-boleto";
import type { Boleto } from "../domain/compra-entrada";
import type { ConsultarBoletoVisitante } from "../ports/in/consultar-boleto-visitante";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import { obtenerBoletoAcreditadoVisitante } from "./acreditacion-visitante";
import type {
  ComandoConsultaBoletoVisitante,
  ResultadoConsultaBoletoVisitante,
} from "./dto";
import {
  construirDetalleBoleto,
  type DependenciasDetalleBoleto,
} from "./enriquecer-boleto";

export interface DependenciasServicioConsultarBoletoVisitante
  extends DependenciasDetalleBoleto {
  consultaBoletos: BoletosConsulta;
}

function noEncontrado(): ResultadoConsultaBoletoVisitante {
  return { estado: "no_encontrado", motivo: MENSAJE_BOLETO_NO_ENCONTRADO };
}

export class ServicioConsultarBoletoVisitante
  implements ConsultarBoletoVisitante
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarBoletoVisitante,
  ) {}

  async ejecutar(
    comando: ComandoConsultaBoletoVisitante,
  ): Promise<ResultadoConsultaBoletoVisitante> {
    const boleto = await obtenerBoletoAcreditadoVisitante(
      comando,
      this.dependencias,
    );
    if (!boleto) return noEncontrado();

    return this.aResultado(boleto);
  }

  private async aResultado(
    boleto: Boleto,
  ): Promise<ResultadoConsultaBoletoVisitante> {
    const detalle = await construirDetalleBoleto(boleto, this.dependencias);
    return { estado: "encontrado", boleto: detalle };
  }
}
