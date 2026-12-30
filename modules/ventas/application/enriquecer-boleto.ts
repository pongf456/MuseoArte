import type { Boleto, ExposicionVenta } from "../domain/compra-entrada";
import { aMetadatosBoleto } from "../domain/consulta-boleto";
import type { TipoEntrada } from "../domain/precio-entrada";
import type { ConsultaExposiciones } from "../ports/out/consulta-exposiciones";
import type { ConsultaToursReserva } from "../ports/out/consulta-tours-reserva";
import type { FirmadorSerial } from "../ports/out/firmador-serial";
import type { TiposEntrada } from "../ports/out/tipos-entrada";
import type {
  BoletoDetalleDTO,
  BoletoResumenDTO,
  DetalleTourBoletoDTO,
} from "./dto";
import { generarSerialBoletoConFirmador } from "./serial-boleto";

const TITULO_EXPOSICION_NO_DISPONIBLE = "Exposición no disponible";
const ETIQUETA_TIPO_NO_DISPONIBLE = "Tipo de entrada no disponible";

export interface DependenciasConstruccionBoleto {
  consultaExposiciones: ConsultaExposiciones;
  tiposEntrada: TiposEntrada;
  consultaTours: ConsultaToursReserva;
}

export interface DependenciasDetalleBoleto extends DependenciasConstruccionBoleto {
  firmadorSerial: FirmadorSerial;
}

/** Resumen de boleto enriquecido con los datos publicados de catálogo y tipos de entrada. */
export function construirResumenBoleto(
  boleto: Boleto,
  exposicion: Pick<ExposicionVenta, "title"> | undefined,
  tipoEntrada: Pick<TipoEntrada, "tag" | "discountPercentage"> | undefined,
): BoletoResumenDTO {
  return {
    id: boleto.id,
    names: boleto.names,
    surnames: boleto.surnames,
    exhibition: {
      id: boleto.exhibitionId,
      title: exposicion?.title ?? TITULO_EXPOSICION_NO_DISPONIBLE,
    },
    ticketType: {
      id: boleto.ticketTypeId,
      tag: tipoEntrada?.tag ?? ETIQUETA_TIPO_NO_DISPONIBLE,
      discountPercentage: tipoEntrada?.discountPercentage ?? 0,
    },
    tourId: boleto.tourId,
    unitPrice: boleto.unitPrice,
    finalPrice: boleto.finalPrice,
    visitDate: boleto.visitDate,
    purchasedAt: boleto.purchasedAt.toISOString(),
    incluyeVisitaGuiada: boleto.tourId !== null,
  };
}

/** Detalle completo: exposición y tipo de entrada publicados, tour si aplica y serial firmado. */
export async function construirDetalleBoleto(
  boleto: Boleto,
  dependencias: DependenciasDetalleBoleto,
): Promise<BoletoDetalleDTO> {
  const [exposicion, tipoEntrada, tour] = await Promise.all([
    dependencias.consultaExposiciones.obtenerParaCompra(boleto.exhibitionId),
    dependencias.tiposEntrada.obtenerPorId(boleto.ticketTypeId),
    boleto.tourId !== null
      ? dependencias.consultaTours.obtenerTourReserva({
          tourId: boleto.tourId,
          visitDate: boleto.visitDate,
        })
      : Promise.resolve(null),
  ]);

  const detalleTour: DetalleTourBoletoDTO | null = tour
    ? {
        id: tour.id,
        guia: {
          id: tour.guia.id,
          names: tour.guia.names,
          surnames: tour.guia.surnames,
        },
        horario: {
          id: tour.horario.id,
          day: tour.horario.day,
          startTime: tour.horario.startTime,
          endTime: tour.horario.endTime,
        },
      }
    : null;

  const serial = generarSerialBoletoConFirmador(
    aMetadatosBoleto(boleto),
    dependencias.firmadorSerial,
  );

  return {
    ...construirResumenBoleto(boleto, exposicion ?? undefined, tipoEntrada ?? undefined),
    serial,
    tour: detalleTour,
  };
}
