import type { ExposicionVenta } from "../../domain/compra-entrada";

// Puerto de salida hacia el catálogo publicado: exposiciones consultables para venta.
export interface ConsultaExposiciones {
  listarParaVenta(): Promise<ExposicionVenta[]>;
  obtenerParaCompra(id: number): Promise<ExposicionVenta | null>;
}
