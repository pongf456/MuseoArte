// Puerto de salida: almacén del token de sesión en la cookie del navegador.
export interface CookieSesion {
  leer(): Promise<string | null>
  escribir(token: string): Promise<void>
  eliminar(): Promise<void>
}
