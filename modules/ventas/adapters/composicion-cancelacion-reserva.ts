import {
  ServicioCancelarReservaOperador,
  ServicioCancelarReservaVisitante,
} from "../application/servicio-cancelar-reserva";
import type {
  ComandoCancelarReservaOperador,
  ComandoCancelarReservaVisitante,
  ResultadoCancelacionReserva,
} from "../application/dto";
import { FirmadorHmac } from "./firmador-hmac";
import { PasarelaPagoSimulada } from "./pasarela-pago-simulada";
import { RepositorioBoletosDrizzle } from "./repositorio-boletos-drizzle";
import { RepositorioConsultaBoletosDrizzle } from "./repositorio-consulta-boletos-drizzle";

function crearDependencias() {
  return {
    consultaBoletos: new RepositorioConsultaBoletosDrizzle(),
    boletosCancelacion: new RepositorioBoletosDrizzle(),
    pasarelaPago: new PasarelaPagoSimulada(),
    firmadorSerial: new FirmadorHmac(),
    ahora: () => new Date(),
  };
}

/** API pública: cancelación de una reserva de visita guiada por el visitante. */
export function cancelarReservaVisitante(
  comando: ComandoCancelarReservaVisitante,
): Promise<ResultadoCancelacionReserva> {
  return new ServicioCancelarReservaVisitante(crearDependencias()).ejecutar(
    comando,
  );
}

/** API pública: cancelación de una reserva de visita guiada por el operador. */
export function cancelarReservaOperador(
  comando: ComandoCancelarReservaOperador,
): Promise<ResultadoCancelacionReserva> {
  return new ServicioCancelarReservaOperador(crearDependencias()).ejecutar(
    comando,
  );
}
