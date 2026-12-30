import type { Usuario } from "../../domain/usuario"

// Puerto de salida: persistencia de usuarios y sus roles.
export interface RepositorioUsuarios {
  buscarPorEmail(email: string): Promise<Usuario | null>
  buscarPorId(id: number): Promise<Usuario | null>
  actualizarUltimoAcceso(id: number, fecha: Date): Promise<void>
}
