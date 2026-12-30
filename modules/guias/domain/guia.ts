// Guías y reglas invariantes de `guides`, `guides_languages` y elegibilidad de usuarios.
export const MAX_LONGITUD_NOMBRE_GUIA = 100

export const MENSAJE_USUARIO_REQUERIDO =
  "Selecciona un usuario activo que no tenga guía"
export const MENSAJE_USUARIO_NO_EXISTE = "El usuario seleccionado no existe."
export const MENSAJE_USUARIO_INACTIVO =
  "El usuario seleccionado está inactivo y no puede registrarse como guía."
export const MENSAJE_USUARIO_YA_ES_GUIA =
  "El usuario seleccionado ya está registrado como guía."
export const MENSAJE_NOMBRES_REQUERIDOS = "Ingresa los nombres del guía"
export const MENSAJE_APELLIDOS_REQUERIDOS = "Ingresa los apellidos del guía"
export const MENSAJE_NOMBRES_LARGOS =
  "Los nombres no pueden superar los 100 caracteres"
export const MENSAJE_APELLIDOS_LARGOS =
  "Los apellidos no pueden superar los 100 caracteres"
export const MENSAJE_IDIOMAS_REQUERIDOS = "Selecciona al menos un idioma"
export const MENSAJE_IDIOMA_INVALIDO =
  "Selecciona idiomas válidos del catálogo"
export const MENSAJE_IDIOMA_REQUERIDO = "Selecciona un idioma válido del catálogo."
export const MENSAJE_IDIOMA_NO_EXISTE =
  "El idioma seleccionado no existe en el catálogo."
export const MENSAJE_IDIOMA_YA_ASIGNADO =
  "Este idioma ya está asignado a tu perfil."
export const MENSAJE_IDIOMA_NO_ASIGNADO =
  "Este idioma no está asignado en tu lista de idiomas de trabajo."
export const MENSAJE_GUIA_NO_VINCULADO_IDIOMAS =
  "Tu usuario no está registrado como guía. Pide a un operador que te registre desde /admin/guias para gestionar tus idiomas."
export const MENSAJE_GUIA_NO_ENCONTRADO = "El guía seleccionado no existe."

export interface Idioma {
  id: number
  tag: string
}

export interface UsuarioCandidato {
  id: number
  email: string
  fullName: string
}

export interface EstadoUsuarioGuia extends UsuarioCandidato {
  activo: boolean
  yaEsGuia: boolean
}

export interface Guia {
  id: number
  userId: number
  names: string
  surnames: string
}

export interface DatosGuia {
  userId: number
  names: string
  surnames: string
}

export interface GuiaDetalle extends Guia {
  usuarioEmail: string
  usuarioNombre: string
  idiomas: Idioma[]
}

const ETIQUETAS_IDIOMA: Record<string, string> = {
  es: "Español",
  en: "Inglés",
  fr: "Francés",
  pt: "Portugués",
  de: "Alemán",
  it: "Italiano",
}

/** Nombre legible para un idioma del catálogo; usa la etiqueta si es desconocido. */
export function etiquetaIdioma(tag: string): string {
  return ETIQUETAS_IDIOMA[tag.trim().toLowerCase()] ?? tag.trim().toUpperCase()
}

function esIdPositivo(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isInteger(valor) && valor > 0
}

/** Valida y normaliza los datos de un guía; lanza Error con mensaje en español. */
export function normalizarDatosGuia(datos: DatosGuia): DatosGuia {
  if (!esIdPositivo(datos.userId)) {
    throw new Error(MENSAJE_USUARIO_REQUERIDO)
  }
  const names = typeof datos.names === "string" ? datos.names.trim() : ""
  if (!names) throw new Error(MENSAJE_NOMBRES_REQUERIDOS)
  if (names.length > MAX_LONGITUD_NOMBRE_GUIA) {
    throw new Error(MENSAJE_NOMBRES_LARGOS)
  }
  const surnames =
    typeof datos.surnames === "string" ? datos.surnames.trim() : ""
  if (!surnames) throw new Error(MENSAJE_APELLIDOS_REQUERIDOS)
  if (surnames.length > MAX_LONGITUD_NOMBRE_GUIA) {
    throw new Error(MENSAJE_APELLIDOS_LARGOS)
  }
  return { userId: datos.userId, names, surnames }
}

export type EvaluacionElegibilidad =
  | { elegible: true }
  | { elegible: false; mensaje: string }

/**
 * Regla 1:1 usuario-guía: solo un usuario activo sin guía puede registrarse.
 */
export function evaluarElegibilidadUsuario(
  estado: Pick<EstadoUsuarioGuia, "activo" | "yaEsGuia">,
): EvaluacionElegibilidad {
  if (!estado.activo) {
    return { elegible: false, mensaje: MENSAJE_USUARIO_INACTIVO }
  }
  if (estado.yaEsGuia) {
    return { elegible: false, mensaje: MENSAJE_USUARIO_YA_ES_GUIA }
  }
  return { elegible: true }
}

/** Normaliza una lista de idiomas: valida ids positivos y elimina duplicados. */
export function normalizarIdiomas(ids: readonly number[]): number[] {
  if (!Array.isArray(ids) || ids.length === 0) {
    throw new Error(MENSAJE_IDIOMAS_REQUERIDOS)
  }
  const unicos: number[] = []
  for (const id of ids) {
    if (!esIdPositivo(id)) {
      throw new Error(MENSAJE_IDIOMA_INVALIDO)
    }
    if (!unicos.includes(id)) unicos.push(id)
  }
  if (unicos.length === 0) throw new Error(MENSAJE_IDIOMAS_REQUERIDOS)
  return unicos
}

/** Ordena guías por apellidos, nombres e id de forma determinista. */
export function compararGuias(
  a: Pick<Guia, "id" | "names" | "surnames">,
  b: Pick<Guia, "id" | "names" | "surnames">,
): number {
  const apellidos = a.surnames.localeCompare(b.surnames, "es")
  if (apellidos !== 0) return apellidos
  const nombres = a.names.localeCompare(b.names, "es")
  if (nombres !== 0) return nombres
  return a.id - b.id
}
