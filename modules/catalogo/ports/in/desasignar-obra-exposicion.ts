import type { ResultadoDesasignarObraExposicion } from "../../application/dto"

// Puerto de entrada: desasociar una obra de una exposición.
export interface DesasignarObraExposicion {
  ejecutar(comando: unknown): Promise<ResultadoDesasignarObraExposicion>
}
