// Puerto de salida: ocupación de cupos por tour y fecha de visita.
// Lo implementa ventas (dueño de `tickets`) y lo inyecta guias para consultar reservas.
export interface OcupacionTours {
  /**
   * Devuelve la cantidad de boletos ocupados por tour para una fecha `YYYY-MM-DD`.
   * Tours sin boletos pueden venir ausentes del mapa (0).
   */
  contarOcupadosPorTour(
    tourIds: number[],
    visitDate: string,
  ): Promise<Record<number, number>>
}
