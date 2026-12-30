// Dominio de guias: entidades y reglas de negocio sin dependencias de UI ni persistencia.
export type {
  BloqueTrabajo,
  SeleccionBloqueTrabajo,
} from "./bloque-trabajo"
export {
  MENSAJE_BLOQUE_DUPLICADO,
  MENSAJE_BLOQUE_INVALIDO,
  MENSAJE_BLOQUE_REQUERIDO,
  MENSAJE_BLOQUES_REPETIDOS,
  MENSAJE_GUIA_NO_VINCULADO,
  claveDuplicadoTour,
  construirBloquesTrabajo,
  normalizarSeleccionBloque,
  validarSeleccionBloques,
} from "./bloque-trabajo"
export type {
  DatosGuia,
  EstadoUsuarioGuia,
  EvaluacionElegibilidad,
  Guia,
  GuiaDetalle,
  Idioma,
  UsuarioCandidato,
} from "./guia"
export {
  MAX_LONGITUD_NOMBRE_GUIA,
  MENSAJE_APELLIDOS_LARGOS,
  MENSAJE_APELLIDOS_REQUERIDOS,
  MENSAJE_GUIA_NO_ENCONTRADO,
  MENSAJE_IDIOMA_INVALIDO,
  MENSAJE_IDIOMAS_REQUERIDOS,
  MENSAJE_NOMBRES_LARGOS,
  MENSAJE_NOMBRES_REQUERIDOS,
  MENSAJE_USUARIO_INACTIVO,
  MENSAJE_USUARIO_NO_EXISTE,
  MENSAJE_USUARIO_REQUERIDO,
  MENSAJE_USUARIO_YA_ES_GUIA,
  compararGuias,
  etiquetaIdioma,
  evaluarElegibilidadUsuario,
  normalizarDatosGuia,
  normalizarIdiomas,
} from "./guia"
export type {
  DatosHorario,
  DiaSemana,
  Horario,
  HorarioSinId,
} from "./horario"
export {
  DIAS_SEMANA,
  ETIQUETAS_DIA,
  MENSAJE_DIA_INVALIDO,
  MENSAJE_DUPLICADO,
  MENSAJE_HORA_INVALIDA,
  MENSAJE_RANGO_HORAS,
  claveDuplicado,
  compararHorarios,
  diaSemanaISO,
  esDiaValido,
  esHoraValida,
  esHorarioValido,
  formatearHora,
  normalizarHora,
  normalizarHorario,
  validarHorario,
} from "./horario"
export type {
  DatosVisitaGuiada,
  GuiaResumen,
  VisitaGuiada,
  VisitaGuiadaDetalle,
} from "./visita-guiada"
export {
  ErrorVisitaGuiadaDuplicada,
  MENSAJE_CUPO_INVALIDO,
  MENSAJE_GUIA_REQUERIDO,
  MENSAJE_HORARIO_NO_EXISTE,
  MENSAJE_HORARIO_REQUERIDO,
  MENSAJE_VISITA_DUPLICADA,
  claveDuplicadoVisitaGuiada,
  compararVisitasGuiadas,
  esVisitaGuiadaValida,
  normalizarDatosVisitaGuiada,
} from "./visita-guiada"
