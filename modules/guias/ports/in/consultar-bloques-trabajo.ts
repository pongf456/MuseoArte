import type { DatosBloquesTrabajoDTO } from "../../application/dto"

// Puerto de entrada: consulta del horario seleccionable del guía autenticado.
export interface ConsultarBloquesTrabajo {
  ejecutar(usuarioId: number): Promise<DatosBloquesTrabajoDTO>
}
