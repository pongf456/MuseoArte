import type {
  DatosGuia,
  EstadoUsuarioGuia,
  Guia,
  GuiaDetalle,
  Idioma,
  UsuarioCandidato,
} from "../../domain/guia"

// Puerto de salida: persistencia de guías (`guides`, `users`, `languages`, `guides_languages`).
export interface RepositorioGuias {
  listarDetalladas(): Promise<GuiaDetalle[]>
  listarUsuariosCandidatos(): Promise<UsuarioCandidato[]>
  listarIdiomas(): Promise<Idioma[]>
  obtenerUsuario(id: number): Promise<EstadoUsuarioGuia | null>
  crear(datos: DatosGuia): Promise<Guia>
  obtenerDetalle(id: number): Promise<GuiaDetalle | null>
  obtenerDetallePorUsuario(userId: number): Promise<GuiaDetalle | null>
  asignarIdiomas(guideId: number, languageIds: number[]): Promise<void>
  quitarIdioma(guideId: number, languageId: number): Promise<boolean>
}
