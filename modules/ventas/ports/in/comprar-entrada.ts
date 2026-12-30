import type { ComandoCompraEntrada, ResultadoCompra } from "../../application/dto";

// Puerto de entrada: caso de uso de compra de entradas en línea.
export interface ComprarEntrada {
  ejecutar(comando: ComandoCompraEntrada): Promise<ResultadoCompra>;
}
