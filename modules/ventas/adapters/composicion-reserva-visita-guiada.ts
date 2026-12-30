import { ServicioReservaVisitaGuiada } from "../application/servicio-reserva-visita-guiada";
import { ServicioConsultarToursVisitaGuiada } from "../application/servicio-consultar-tours-visita-guiada";
import type { ReservarVisitaGuiada } from "../ports/in/reservar-visita-guiada";
import type {
  ComandoReservaVisitaGuiada,
  OpcionesReservaVisitaGuiada,
  ResultadoReservaVisitaGuiada,
  TourReservableDTO,
} from "../application/dto";
import { ConsultaExposicionesCatalogo } from "./consulta-exposiciones-catalogo";
import { ConsultaToursGuias } from "./consulta-tours-guias";
import { FirmadorHmac } from "./firmador-hmac";
import { PasarelaPagoSimulada } from "./pasarela-pago-simulada";
import { RepositorioBoletosDrizzle } from "./repositorio-boletos-drizzle";
import { RepositorioTiposEntradaDrizzle } from "./repositorio-tipos-entrada-drizzle";

function crearServicioReservaVisitaGuiada(): ReservarVisitaGuiada {
  return new ServicioReservaVisitaGuiada({
    consultaExposiciones: new ConsultaExposicionesCatalogo(),
    tiposEntrada: new RepositorioTiposEntradaDrizzle(),
    consultaTours: new ConsultaToursGuias(),
    boletosVisitaGuiada: new RepositorioBoletosDrizzle(),
    pasarelaPago: new PasarelaPagoSimulada(),
    firmadorSerial: new FirmadorHmac(),
    ahora: () => new Date(),
  });
}

/** API pública de reserva de visitas guiadas con adaptadores reales. */
export function reservarVisitaGuiada(
  comando: ComandoReservaVisitaGuiada,
): Promise<ResultadoReservaVisitaGuiada> {
  return crearServicioReservaVisitaGuiada().ejecutar(comando);
}

export function consultarToursVisitaGuiada(consulta: {
  visitDate: string;
  languageId: number;
}): Promise<TourReservableDTO[]> {
  return new ServicioConsultarToursVisitaGuiada({
    consultaTours: new ConsultaToursGuias(),
  }).ejecutar(consulta);
}

export async function obtenerOpcionesReservaVisitaGuiada(): Promise<OpcionesReservaVisitaGuiada> {
  const consultaTours = new ConsultaToursGuias();
  const [exposiciones, tiposEntrada, idiomas] = await Promise.all([
    new ConsultaExposicionesCatalogo().listarParaVenta(),
    new RepositorioTiposEntradaDrizzle().listar(),
    consultaTours.listarIdiomas(),
  ]);
  return { exposiciones, tiposEntrada, idiomas };
}
