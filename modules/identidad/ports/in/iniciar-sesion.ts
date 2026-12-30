import type { CredencialesInicioSesion, ResultadoInicioSesion } from "../../application/iniciar-sesion"

// Puerto de entrada: caso de uso de inicio de sesión.
export interface IniciarSesion {
  ejecutar(credenciales: CredencialesInicioSesion): Promise<ResultadoInicioSesion>
}
