// Puerto de salida: verificación de contraseña contra su hash.
export interface VerificadorPassword {
  verificar(hash: string, password: string): Promise<boolean>
  /** Ejecuta el mismo costo de verificación contra un hash señuelo, sin revelar el resultado. */
  verificarSenuelo(password: string): Promise<void>
}
