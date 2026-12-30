import { esIdPositivo } from "../domain/compra-entrada";
import {
  compararBoletosOperador,
  normalizarFiltrosBoletosOperador,
  type FiltrosBoletosOperadorEntrada,
} from "../domain/consulta-boleto";
import type {
  ConsultarBoletosOperador,
  ConsultarDetalleBoletoOperador,
} from "../ports/in/consultar-boletos-operador";
import type { BoletosConsulta } from "../ports/out/boletos-consulta";
import type { BoletoDetalleDTO, BoletoResumenDTO } from "./dto";
import {
  construirDetalleBoleto,
  construirResumenBoleto,
  type DependenciasDetalleBoleto,
} from "./enriquecer-boleto";

export interface DependenciasServicioConsultarBoletosOperador
  extends DependenciasDetalleBoleto {
  consultaBoletos: BoletosConsulta;
}

export class ServicioConsultarBoletosOperador
  implements ConsultarBoletosOperador, ConsultarDetalleBoletoOperador
{
  constructor(
    private readonly dependencias: DependenciasServicioConsultarBoletosOperador,
  ) {}

  async ejecutar(
    filtrosEntrada: FiltrosBoletosOperadorEntrada,
  ): Promise<BoletoResumenDTO[]> {
    const filtros = normalizarFiltrosBoletosOperador(filtrosEntrada ?? {});
    const { consultaBoletos, consultaExposiciones, tiposEntrada } =
      this.dependencias;

    const [boletos, exposiciones, tipos] = await Promise.all([
      consultaBoletos.buscar(filtros),
      consultaExposiciones.listarParaVenta(),
      tiposEntrada.listar(),
    ]);

    const exposicionesPorId = new Map(
      exposiciones.map((exposicion) => [exposicion.id, exposicion]),
    );
    const tiposPorId = new Map(tipos.map((tipo) => [tipo.id, tipo]));

    return [...boletos]
      .sort(compararBoletosOperador)
      .map((boleto) =>
        construirResumenBoleto(
          boleto,
          exposicionesPorId.get(boleto.exhibitionId),
          tiposPorId.get(boleto.ticketTypeId),
        ),
      );
  }

  async obtenerDetalle(id: number): Promise<BoletoDetalleDTO | null> {
    if (!esIdPositivo(id)) return null;

    const boleto = await this.dependencias.consultaBoletos.obtenerPorId(id);
    if (!boleto) return null;

    return construirDetalleBoleto(boleto, this.dependencias);
  }
}
