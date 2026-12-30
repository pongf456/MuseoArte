// Aplicación de identidad: casos de uso y DTOs.
export type {
  CredencialesInicioSesion,
} from "./esquema-credenciales"
export { esquemaCredencialesInicioSesion } from "./esquema-credenciales"
export type {
  DependenciasIniciarSesion,
  MotivoFalloInicioSesion,
  ResultadoInicioSesion,
} from "./iniciar-sesion"
export { iniciarSesion, mensajeErrorInicioSesion } from "./iniciar-sesion"
