import type {
  AccionItemPrestamo,
  EstadoConvenio,
  EstadoItemPrestamo,
  ItemPrestamoPendienteTransito,
} from "../../domain/prestamo"

// Puerto de salida: persistencia de ítems de préstamo (`loan_items`).
export type ResultadoTransitoItemPrestamoRepositorio =
  | { estado: "actualizado" }
  | { estado: "no_encontrado" }
  | { estado: "convenio_no_formalizado" }
  | { estado: "item_no_solicitado" }

export type ResultadoGestionItemPrestamoRepositorio =
  | { estado: "actualizado"; receivedAt: string; returnedAt: string | null }
  | { estado: "no_encontrado" }
  | { estado: "convenio_no_formalizado"; estadoConvenio: EstadoConvenio }
  | { estado: "item_estado_invalido"; estadoItem: EstadoItemPrestamo }
  | { estado: "item_sin_recepcion" }
  | { estado: "fechas_invalidas" }

export interface RepositorioPrestamos {
  listarItemsPendientesTransito(): Promise<ItemPrestamoPendienteTransito[]>
  marcarItemEnTransito(
    loanAgreementId: number,
    artworkId: number,
  ): Promise<ResultadoTransitoItemPrestamoRepositorio>
  gestionarItemPrestamo(
    loanAgreementId: number,
    artworkId: number,
    accion: AccionItemPrestamo,
  ): Promise<ResultadoGestionItemPrestamoRepositorio>
}
