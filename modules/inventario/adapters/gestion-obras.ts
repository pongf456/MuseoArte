import type { ResultadoRegistroObra } from "../application/dto"
import { ServicioRegistrarObra } from "../application/servicio-registrar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { RepositorioObrasDrizzle } from "./repositorio-obras-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioObras: RepositorioObras = new RepositorioObrasDrizzle()

export function registrarObra(
  comando: unknown,
): Promise<ResultadoRegistroObra> {
  return new ServicioRegistrarObra({ repositorioObras }).ejecutar(comando)
}
