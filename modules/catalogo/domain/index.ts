// Dominio de catalogo: entidades y reglas de negocio sin dependencias de UI ni persistencia.
export type {
  Exposicion,
  ExposicionCatalogo,
  ExposicionDetalle,
  FiltrosExposiciones,
  FiltrosExposicionesEntrada,
  Obra,
  ObraAsignada,
  TipoExposicion,
  TipoObra,
} from "./exposicion"
export {
  TIPOS_EXPOSICION,
  TIPOS_OBRA,
  aExposicionCatalogo,
  aObraExposicion,
  compararExposicionesPorInicio,
  esExposicionDestacada,
  esExposicionValida,
  esFechaISOValida,
  esIdExposicionValido,
  esObraValida,
  esTipoExposicion,
  esTipoObra,
  normalizarFiltrosExposiciones,
  parsearIdExposicion,
  validarExposicion,
} from "./exposicion"
