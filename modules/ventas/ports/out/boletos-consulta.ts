import type { Boleto } from "../../domain/compra-entrada";
import type { FiltrosBoletosOperador } from "../../domain/consulta-boleto";

// Puerto de salida: lectura de boletos (`tickets`) para la consulta del visitante y del operador.
export interface BoletosConsulta {
  obtenerPorId(id: number): Promise<Boleto | null>;
  buscar(filtros: FiltrosBoletosOperador): Promise<Boleto[]>;
}
