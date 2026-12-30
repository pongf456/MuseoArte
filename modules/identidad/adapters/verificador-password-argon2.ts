import argon2 from "argon2"
import type { VerificadorPassword } from "../ports/out/verificador-password"

// Hash argon2id fijo con los mismos parámetros que los hashes reales.
// Solo se usa para igualar el tiempo de respuesta cuando el correo no existe.
const HASH_SENUELO =
  "$argon2id$v=19$m=65536,t=3,p=4$P2dei/eYGMrXn6durh4n8g$BFKKOnJZebGQXHnhqVHmZHXdrFVw9m1jOwGNUZz+VKM"

export class VerificadorPasswordArgon2 implements VerificadorPassword {
  async verificar(hash: string, password: string): Promise<boolean> {
    try {
      return await argon2.verify(hash, password)
    } catch {
      // Hash malformado o vacío: se trata como contraseña inválida.
      return false
    }
  }

  async verificarSenuelo(password: string): Promise<void> {
    try {
      await argon2.verify(HASH_SENUELO, password)
    } catch {
      // El resultado se ignora siempre: la contraseña no es válida para nadie.
    }
  }
}
