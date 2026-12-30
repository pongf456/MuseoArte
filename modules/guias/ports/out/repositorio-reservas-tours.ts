import type { ReservaTour } from "../../domain/visita-guiada"

// Puerto de salida: reservas (boletos con tour asignado) en modo solo lectura.
export interface RepositorioReservasTours {
  /** Cantidad de boletos reservados por tour; tours sin reservas pueden faltar (0). */
  contarPorTour(tourIds: number[]): Promise<Record<number, number>>
  listarPorTour(tourId: number): Promise<ReservaTour[]>
}
