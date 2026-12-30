import type {
  ResultadoActualizarObra,
  ResultadoEliminacionObra,
  ResultadoRegistroObra,
  ResultadoReubicarObra,
} from "../application/dto"
import { ServicioActualizarObra } from "../application/servicio-actualizar-obra"
import { ServicioEliminarObra } from "../application/servicio-eliminar-obra"
import { ServicioRegistrarObra } from "../application/servicio-registrar-obra"
import { ServicioReubicarObra } from "../application/servicio-reubicar-obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { RepositorioObrasDrizzle } from "./repositorio-obras-drizzle"

// Composición de adaptadores reales para páginas y acciones del backoffice.
const repositorioObras: RepositorioObras = new RepositorioObrasDrizzle()

export function registrarObra(
  comando: unknown,
): Promise<ResultadoRegistroObra> {
  return new ServicioRegistrarObra({ repositorioObras }).ejecutar(comando)
}

export function actualizarObra(
  comando: unknown,
): Promise<ResultadoActualizarObra> {
  return new ServicioActualizarObra({ repositorioObras }).ejecutar(comando)
}

export function eliminarObra(
  comando: unknown,
): Promise<ResultadoEliminacionObra> {
  return new ServicioEliminarObra({ repositorioObras }).ejecutar(comando)
}

export function reubicarObra(
  comando: unknown,
): Promise<ResultadoReubicarObra> {
  return new ServicioReubicarObra({ repositorioObras }).ejecutar(comando)
}
