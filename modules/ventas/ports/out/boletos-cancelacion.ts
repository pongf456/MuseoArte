// Puerto de salida: eliminación de boletos (`tickets`) al cancelar una reserva de visita guiada.
// Contrato: `eliminarPorId` borra la fila del boleto y devuelve true si existía y fue eliminada;
// si no existe devuelve false sin lanzar.
export interface BoletosCancelacion {
  eliminarPorId(id: number): Promise<boolean>;
}
