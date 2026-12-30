import type { DatosGestionVisitasGuiadasDTO } from "../../application/dto"

// Puerto de entrada: caso de uso para consultar visitas, guías y horarios.
export interface ConsultarVisitasGuiadas {
  ejecutar(): Promise<DatosGestionVisitasGuiadasDTO>
}
