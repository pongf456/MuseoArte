// Puerto de salida: reclamación atómica del boleto (`tickets`) al cancelar una reserva de visita guiada.
// Contrato: `reclamarPorId` elimina en una sola operación condicional la fila del boleto solo si
// corresponde a una reserva de visita guiada (`tour_id` no nulo) y la visita no ha pasado
// (`visit_date >= hoy`). Devuelve true únicamente al llamador que efectivamente eliminó la fila;
// si no existía, ya fue eliminada o no cumple las condiciones, devuelve false sin lanzar.
export interface BoletosCancelacion {
  reclamarPorId(id: number, hoy: string): Promise<boolean>;
}
