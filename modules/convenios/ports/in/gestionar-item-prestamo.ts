import type { ResultadoGestionItemPrestamo } from "../../application/dto"

// Puerto de entrada: recepciona o verifica un ítem de un convenio formalizado.
export interface GestionarItemPrestamo {
  ejecutar(comando: unknown): Promise<ResultadoGestionItemPrestamo>
}
