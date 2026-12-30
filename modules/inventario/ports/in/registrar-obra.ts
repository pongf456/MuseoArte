import type { ResultadoRegistroObra } from "../../application/dto"

// Puerto de entrada: caso de uso para registrar una obra en el inventario.
export interface RegistrarObra {
  ejecutar(comando: unknown): Promise<ResultadoRegistroObra>
}
