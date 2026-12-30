import type { ItemPrestamoPendienteDTO } from "../../application/dto"

// Puerto de entrada: lista ítems solicitados de convenios formalizados.
export interface ConsultarItemsPendientesTransito {
  ejecutar(): Promise<ItemPrestamoPendienteDTO[]>
}
