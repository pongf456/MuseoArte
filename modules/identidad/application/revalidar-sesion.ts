import { aUsuarioSesion, type UsuarioSesion } from "../domain/usuario"
import type { RepositorioUsuarios } from "../ports/out/repositorio-usuarios"

export interface DependenciasRevalidarSesion {
  repositorioUsuarios: RepositorioUsuarios
}

/**
 * Revalida la sesión contra la base de datos: el usuario debe seguir existiendo,
 * activo y con roles vigentes. Nunca confía en los roles del token.
 */
export async function revalidarSesion(
  idUsuario: number,
  dependencias: DependenciasRevalidarSesion,
): Promise<UsuarioSesion | null> {
  const usuario = await dependencias.repositorioUsuarios.buscarPorId(idUsuario)
  if (!usuario || !usuario.isActive || usuario.roles.length === 0) return null
  return aUsuarioSesion(usuario)
}
