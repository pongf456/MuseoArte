import { ServicioCompraEntrada } from "../application/servicio-compra-entrada";
import type { ComprarEntrada } from "../ports/in/comprar-entrada";
import type {
  ComandoCompraEntrada,
  ResultadoCompra,
} from "../application/dto";
import type { ExposicionVenta } from "../domain/compra-entrada";
import type { TipoEntrada } from "../domain/precio-entrada";
import { ConsultaExposicionesCatalogo } from "./consulta-exposiciones-catalogo";
import { FirmadorHmac } from "./firmador-hmac";
import { PasarelaPagoSimulada } from "./pasarela-pago-simulada";
import { RepositorioBoletosDrizzle } from "./repositorio-boletos-drizzle";
import { RepositorioTiposEntradaDrizzle } from "./repositorio-tipos-entrada-drizzle";

function crearServicioCompraEntrada(): ComprarEntrada {
  return new ServicioCompraEntrada({
    consultaExposiciones: new ConsultaExposicionesCatalogo(),
    tiposEntrada: new RepositorioTiposEntradaDrizzle(),
    boletos: new RepositorioBoletosDrizzle(),
    pasarelaPago: new PasarelaPagoSimulada(),
    firmadorSerial: new FirmadorHmac(),
    ahora: () => new Date(),
  });
}

/** API pública de compra: consume el caso de uso con adaptadores reales. */
export function comprarEntrada(
  comando: ComandoCompraEntrada,
): Promise<ResultadoCompra> {
  return crearServicioCompraEntrada().ejecutar(comando);
}

export async function obtenerOpcionesCompraEntrada(): Promise<{
  exposiciones: ExposicionVenta[];
  tiposEntrada: TipoEntrada[];
}> {
  const [exposiciones, tiposEntrada] = await Promise.all([
    new ConsultaExposicionesCatalogo().listarParaVenta(),
    new RepositorioTiposEntradaDrizzle().listar(),
  ]);
  return { exposiciones, tiposEntrada };
}
