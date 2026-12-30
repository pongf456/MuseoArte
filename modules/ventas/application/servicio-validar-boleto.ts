import type { Boleto } from "../domain/compra-entrada";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { ValidarBoleto } from "../ports/in/validar-boleto";
import { obtenerBoletoAcreditadoVisitante } from "./acreditacion-visitante";
import type {
  ComandoValidarBoleto,
  ResultadoValidacionBoleto,
} from "./dto";
import {
  construirDetalleBoleto,
  type DependenciasDetalleBoleto,
} from "./enriquecer-boleto";

export interface DependenciasServicioValidarBoleto
  extends DependenciasDetalleBoleto {
  consultaBoletos: BoletosConsulta;
}

export class ServicioValidarBoleto implements ValidarBoleto {
  constructor(
    private readonly dependencias: DependenciasServicioValidarBoleto,
  ) {}

  async ejecutar(
    comando: ComandoValidarBoleto,
  ): Promise<ResultadoValidacionBoleto> {
    const boleto = await obtenerBoletoAcreditadoVisitante(
      comando,
      this.dependencias,
    );
    if (!boleto) return { estado: "invalido" };

    return this.aResultado(boleto, comando);
  }

  private async aResultado(
    boleto: Boleto,
    comando: ComandoValidarBoleto,
  ): Promise<ResultadoValidacionBoleto> {
    const detalle = await construirDetalleBoleto(boleto, this.dependencias);
    return {
      estado: "valido",
      boleto: {
        id: detalle.id,
        names: detalle.names,
        surnames: detalle.surnames,
        exhibition: detalle.exhibition,
        ticketType: detalle.ticketType,
        visitDate: detalle.visitDate,
        tour: detalle.tour,
        serial: comando.modo === "serial" ? comando.serial.trim() : null,
      },
    };
  }
}
