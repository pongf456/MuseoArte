import type { ResultadoReubicarObra } from "../../application/dto"

// Puerto de entrada: caso de uso para reubicar una obra en tránsito.
export interface ReubicarObra {
  ejecutar(comando: unknown): Promise<ResultadoReubicarObra>
}
