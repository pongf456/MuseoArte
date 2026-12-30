// Dominio de identidad: entidades y reglas del usuario y sus roles.
export type { RolSistema, Usuario, UsuarioSesion } from "./usuario"
export {
  ROLES_SISTEMA,
  aUsuarioSesion,
  esRolSistema,
  filtrarRolesValidos,
  normalizarEmail,
} from "./usuario"
