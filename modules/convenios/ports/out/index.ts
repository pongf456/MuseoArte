// Puertos de salida de convenios: interfaces hacia infraestructura (persistencia, servicios externos).
export type {
  RepositorioConvenios,
  ResultadoCierreConvenioRepositorio,
  ResultadoFormalizacionConvenioRepositorio,
  ResultadoRespuestaPrestamoRepositorio,
} from "./repositorio-convenios"
export type {
  RepositorioMuseosExternos,
  ResultadoEliminacionMuseoExternoRepositorio,
} from "./repositorio-museos-externos"
export type {
  RepositorioPrestamos,
  ResultadoGestionItemPrestamoRepositorio,
  ResultadoTransitoItemPrestamoRepositorio,
} from "./repositorio-prestamos"
