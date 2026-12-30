import argon2 from "argon2"
import type { VerificadorPassword } from "../ports/out/verificador-password"

export class VerificadorPasswordArgon2 implements VerificadorPassword {
  async verificar(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password)
    } catch {
      // Hash malformado o vacío: se trata como contraseña inválida.
      return false
    }
  }
}
