// Dominio de convenios: entidades y reglas de negocio sin dependencias de UI ni persistencia.
export type {
  DatosMuseoExterno,
  MuseoExterno,
} from "./museo-externo"
export {
  ErrorNombreMuseoDuplicado,
  MAX_LONGITUD_NOMBRE_MUSEO,
  MENSAJE_MUSEO_CON_REFERENCIAS,
  MENSAJE_MUSEO_NO_ENCONTRADO,
  MENSAJE_NOMBRE_MUSEO_DUPLICADO,
  MENSAJE_NOMBRE_MUSEO_LARGO,
  MENSAJE_NOMBRE_MUSEO_REQUERIDO,
  compararMuseosExternos,
  parsearIdMuseoExterno,
} from "./museo-externo"
