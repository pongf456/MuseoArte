import { ServicioConsultarBoletoVisitante } from "../application/servicio-consultar-boleto-visitante";
import { ServicioConsultarBoletosOperador } from "../application/servicio-consultar-boletos-operador";
import { ServicioValidarBoleto } from "../application/servicio-validar-boleto";
import type {
  BoletoDetalleDTO,
  BoletoResumenDTO,
  ComandoConsultaBoletoVisitante,
  ComandoValidarBoleto,
  ResultadoConsultaBoletoVisitante,
  ResultadoValidacionBoleto,
} from "../application/dto";
import type { FiltrosBoletosOperadorEntrada } from "../domain/consulta-boleto";
import { ConsultaExposicionesCatalogo } from "./consulta-exposiciones-catalogo";
import { ConsultaToursGuias } from "./consulta-tours-guias";
import { FirmadorHmac } from "./firmador-hmac";
import { RepositorioConsultaBoletosDrizzle } from "./repositorio-consulta-boletos-drizzle";
import { RepositorioTiposEntradaDrizzle } from "./repositorio-tipos-entrada-drizzle";

function crearDependencias() {
  return {
    consultaBoletos: new RepositorioConsultaBoletosDrizzle(),
    consultaExposiciones: new ConsultaExposicionesCatalogo(),
    tiposEntrada: new RepositorioTiposEntradaDrizzle(),
    consultaTours: new ConsultaToursGuias(),
    firmadorSerial: new FirmadorHmac(),
  };
}

/** API pública de consulta del visitante: datos del boleto o serial firmado. */
export function consultarBoletoVisitante(
  comando: ComandoConsultaBoletoVisitante,
): Promise<ResultadoConsultaBoletoVisitante> {
  return new ServicioConsultarBoletoVisitante(crearDependencias()).ejecutar(
    comando,
  );
}

/** API pública del operador: listado filtrado de boletos. */
export function consultarBoletosOperador(
  filtros: FiltrosBoletosOperadorEntrada,
): Promise<BoletoResumenDTO[]> {
  return new ServicioConsultarBoletosOperador(crearDependencias()).ejecutar(
    filtros,
  );
}

/** API pública del operador: detalle completo de un boleto. */
export function consultarDetalleBoletoOperador(
  id: number,
): Promise<BoletoDetalleDTO | null> {
  return new ServicioConsultarBoletosOperador(crearDependencias()).obtenerDetalle(
    id,
  );
}

/** API pública del operador: validación de boleto por QR o datos del visitante. */
export function validarBoleto(
  comando: ComandoValidarBoleto,
): Promise<ResultadoValidacionBoleto> {
  return new ServicioValidarBoleto(crearDependencias()).ejecutar(comando);
}
