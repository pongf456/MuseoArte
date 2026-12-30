// Puerto de salida: verificación de contraseña contra su hash.
export interface VerificadorPassword {
  verificar(hash: string, password: string): Promise<boolean>
}
