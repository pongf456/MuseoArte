import type {
  FiltrosBoletosOperadorEntrada,
} from "../../domain/consulta-boleto";
import type { BoletoDetalleDTO, BoletoResumenDTO } from "../../application/dto";

// Puerto de entrada: listado filtrado de boletos para el operador.
export interface ConsultarBoletosOperador {
  ejecutar(
    filtros: FiltrosBoletosOperadorEntrada,
  ): Promise<BoletoResumenDTO[]>;
}

// Puerto de entrada: detalle de un boleto para el operador.
export interface ConsultarDetalleBoletoOperador {
  obtenerDetalle(id: number): Promise<BoletoDetalleDTO | null>;
}
