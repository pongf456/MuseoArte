import {
  obtenerCatalogoExposiciones,
  obtenerDetalleExposicion,
  type ExposicionCatalogo,
  type ExposicionDetalle,
} from "@/modules/catalogo";
import {
  validarExposicionVenta,
  type ExposicionVenta,
} from "../domain/compra-entrada";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";

/** Puerto publicado de catalogo consumido por ventas (sin tocar sus tablas). */
export interface FuenteCatalogoExposiciones {
  listar(): Promise<ExposicionCatalogo[]>;
  obtenerDetalle(id: number): Promise<ExposicionDetalle | null>;
}

const fuenteCatalogoPublica: FuenteCatalogoExposiciones = {
  listar: () => obtenerCatalogoExposiciones(),
  obtenerDetalle: (id) => obtenerDetalleExposicion(id),
};

/** Traduce el DTO público de catalogo al DTO propio de ventas. */
export function aExposicionVenta(
  exposicion: ExposicionCatalogo,
): ExposicionVenta {
  const traducida: ExposicionVenta = {
    id: exposicion.id,
    title: exposicion.title,
    type: exposicion.type,
    startDate: exposicion.startDate,
    endDate: exposicion.endDate,
    ticketPrice: exposicion.ticketPrice,
  };
  validarExposicionVenta(traducida);
  return traducida;
}

export class ConsultaExposicionesCatalogo implements ConsultaExposiciones {
  constructor(
    private readonly fuente: FuenteCatalogoExposiciones = fuenteCatalogoPublica,
  ) {}

  async listarParaVenta(): Promise<ExposicionVenta[]> {
    const exposiciones = await this.fuente.listar();
    return exposiciones.map(aExposicionVenta);
  }

  async obtenerParaCompra(id: number): Promise<ExposicionVenta | null> {
    const detalle = await this.fuente.obtenerDetalle(id);
    if (!detalle) return null;
    return aExposicionVenta(detalle);
  }
}
