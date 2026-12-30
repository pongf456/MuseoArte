import type { UsuarioSesion } from "../../domain/usuario"

// Puertos de salida para emitir y verificar el token de sesión.
export interface FirmadorJwt {
  firmar(usuario: UsuarioSesion): Promise<string>
}

export interface VerificadorJwt {
  verificar(token: string): Promise<UsuarioSesion | null>
}
