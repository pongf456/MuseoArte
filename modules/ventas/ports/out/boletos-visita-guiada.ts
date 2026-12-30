import type { Boleto, NuevoBoleto } from "../../domain/compra-entrada"

export interface CupoTourReserva {
  tourId: number
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string
  maxCapacity: number
}

// Puerto de salida: persistencia atómica de boletos de visita guiada con control de cupo.
// Contrato: `guardarVariosConCupo` bloquea el tour y recuenta ocupados por `(tour_id, visit_date)`
// en la misma transacción; si el cupo no alcanza rechaza con ErrorCupoInsuficiente y no inserta nada.
export interface BoletosVisitaGuiada {
  contarOcupadosPorTour(
    tourIds: number[],
    visitDate: string,
  ): Promise<Record<number, number>>
  guardarVariosConCupo(
    boletos: NuevoBoleto[],
    cupo: CupoTourReserva,
  ): Promise<Boleto[]>
}
