import type { Boleto, NuevoBoleto } from "../../domain/compra-entrada";

// Puerto de salida: persistencia atómica de boletos (`tickets`).
// Contrato: guardarVarios inserta todos los boletos en una transacción;
// si alguno falla no deja registros parciales y rechaza la promesa.
export interface Boletos {
  guardarVarios(boletos: NuevoBoleto[]): Promise<Boleto[]>;
}
