import type { MetadatosBoleto } from "../../domain/boleto";

// Puerto de salida para recuperar los metadatos firmados de un boleto por su identificador.
export interface ConsultaBoleto {
  obtenerPorId(id: number): Promise<MetadatosBoleto | null>;
}
