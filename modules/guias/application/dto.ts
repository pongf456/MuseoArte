import type { BloqueTrabajo } from "../domain/bloque-trabajo"
import type { DiaSemana, Horario } from "../domain/horario"
import { formatearHora } from "../domain/horario"
import type {
  GuiaDetalle,
  Idioma,
  UsuarioCandidato,
} from "../domain/guia"
import type {
  ReservaTour,
  VisitaGuiada,
  VisitaGuiadaDetalle,
} from "../domain/visita-guiada"

/** DTO de frontera: horario con horas listas para mostrar (`HH:MM`). */
export interface HorarioDTO {
  id: number
  day: DiaSemana
  startTime: string
  endTime: string
}

export interface ErroresValidacionHorario {
  day?: string
  startTime?: string
  endTime?: string
}

export type ResultadoRegistroHorario =
  | { ok: true; horario: HorarioDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionHorario
    }
  | { ok: false; codigo: "duplicado"; mensaje: string }

export function aHorarioDTO(horario: Horario): HorarioDTO {
  return {
    id: horario.id,
    day: horario.day,
    startTime: formatearHora(horario.startTime),
    endTime: formatearHora(horario.endTime),
  }
}

/** DTO de frontera: idioma del catálogo. */
export interface IdiomaDTO {
  id: number
  tag: string
}

/** DTO de frontera: usuario activo que puede registrarse como guía. */
export interface UsuarioCandidatoDTO {
  id: number
  email: string
  fullName: string
}

/** DTO de frontera: guía con los datos de su usuario e idiomas asignados. */
export interface GuiaDTO {
  id: number
  userId: number
  names: string
  surnames: string
  usuarioEmail: string
  usuarioNombre: string
  idiomas: IdiomaDTO[]
}

/** Datos completos para la pantalla de gestión de guías. */
export interface DatosGestionGuiasDTO {
  guias: GuiaDTO[]
  usuariosCandidatos: UsuarioCandidatoDTO[]
  idiomas: IdiomaDTO[]
}

export interface ErroresValidacionGuia {
  userId?: string
  names?: string
  surnames?: string
}

export type ResultadoRegistroGuia =
  | { ok: true; guia: GuiaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionGuia
    }
  | {
      ok: false
      codigo: "usuario_no_existe" | "usuario_inactivo" | "usuario_ya_es_guia"
      mensaje: string
    }

export interface ErroresValidacionAsignacionIdiomas {
  guideId?: string
  languageIds?: string
}

export type ResultadoAsignacionIdiomas =
  | { ok: true; guia: GuiaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionAsignacionIdiomas
    }
  | { ok: false; codigo: "guia_no_encontrada"; mensaje: string }

export function aIdiomaDTO(idioma: Idioma): IdiomaDTO {
  return { id: idioma.id, tag: idioma.tag }
}

/** Datos de la pantalla «Mis idiomas» del guía (U40 / UI-A17). */
export interface DatosIdiomasGuiaDTO {
  guia: GuiaOpcionDTO | null
  idiomas: IdiomaDTO[]
  disponibles: IdiomaDTO[]
}

export interface ErroresValidacionIdiomaGuia {
  languageId?: string
}

export type ResultadoAgregarIdiomaGuia =
  | { ok: true; idioma: IdiomaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionIdiomaGuia
    }
  | {
      ok: false
      codigo: "guia_no_vinculado" | "duplicado"
      mensaje: string
    }

export type ResultadoEliminarIdiomaGuia =
  | { ok: true; languageId: number }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionIdiomaGuia
    }
  | {
      ok: false
      codigo: "guia_no_vinculado" | "no_asignado"
      mensaje: string
    }

export function aUsuarioCandidatoDTO(
  usuario: UsuarioCandidato,
): UsuarioCandidatoDTO {
  return {
    id: usuario.id,
    email: usuario.email,
    fullName: usuario.fullName,
  }
}

export function aGuiaDTO(guia: GuiaDetalle): GuiaDTO {
  return {
    id: guia.id,
    userId: guia.userId,
    names: guia.names,
    surnames: guia.surnames,
    usuarioEmail: guia.usuarioEmail,
    usuarioNombre: guia.usuarioNombre,
    idiomas: guia.idiomas.map(aIdiomaDTO),
  }
}

/** DTO de frontera: guía disponible para programar visitas. */
export interface GuiaOpcionDTO {
  id: number
  names: string
  surnames: string
}

/** DTO de frontera: visita programada con los datos de su guía y horario. */
export interface VisitaGuiadaDTO {
  id: number
  guideId: number
  scheduleId: number
  maxCapacity: number
  guia: GuiaOpcionDTO
  horario: HorarioDTO
}

/** DTO de frontera: visita asignada al guía con el total de reservas. */
export interface VisitaGuiadaAsignadaDTO extends VisitaGuiadaDTO {
  boletosReservados: number
}

/** DTO de frontera: reserva individual asociada a un tour. */
export interface ReservaTourDTO {
  id: number
  names: string
  surnames: string
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string
}

/** Datos de la pantalla «Mis visitas» (U39 / UI-A16). */
export interface DatosMisVisitasDTO {
  guia: GuiaOpcionDTO | null
  visitas: VisitaGuiadaAsignadaDTO[]
}

/** Detalle de una visita asignada con sus reservas. */
export interface DetalleVisitaAsignadaDTO extends VisitaGuiadaAsignadaDTO {
  reservas: ReservaTourDTO[]
}

export function aReservaTourDTO(reserva: ReservaTour): ReservaTourDTO {
  return {
    id: reserva.id,
    names: reserva.names,
    surnames: reserva.surnames,
    visitDate: reserva.visitDate,
  }
}

export function aVisitaGuiadaAsignadaDTO(
  visita: VisitaGuiadaDetalle,
  boletosReservados: number,
): VisitaGuiadaAsignadaDTO {
  return {
    ...aVisitaGuiadaDTO(visita),
    boletosReservados: Number.isFinite(boletosReservados)
      ? Math.max(0, Math.floor(boletosReservados))
      : 0,
  }
}

/** Datos completos para la pantalla de visitas guiadas. */
export interface DatosGestionVisitasGuiadasDTO {
  visitas: VisitaGuiadaDTO[]
  guias: GuiaOpcionDTO[]
  horarios: HorarioDTO[]
}

export interface ErroresValidacionVisitaGuiada {
  guideId?: string
  scheduleId?: string
  maxCapacity?: string
}

export type ResultadoProgramarVisitaGuiada =
  | { ok: true; visita: VisitaGuiadaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionVisitaGuiada
    }
  | {
      ok: false
      codigo: "duplicado" | "guia_no_encontrado" | "horario_no_encontrado"
      mensaje: string
    }

export function aGuiaOpcionDTO(
  guia: Pick<GuiaDetalle, "id" | "names" | "surnames">,
): GuiaOpcionDTO {
  return { id: guia.id, names: guia.names, surnames: guia.surnames }
}

export function aVisitaGuiadaDTO(
  visita: VisitaGuiadaDetalle,
): VisitaGuiadaDTO {
  return {
    id: visita.id,
    guideId: visita.guideId,
    scheduleId: visita.scheduleId,
    maxCapacity: visita.maxCapacity,
    guia: aGuiaOpcionDTO(visita.guia),
    horario: aHorarioDTO(visita.horario),
  }
}

export function aVisitaGuiadaCreadaDTO(
  visita: VisitaGuiada,
  guia: GuiaOpcionDTO,
  horario: Horario,
): VisitaGuiadaDTO {
  return {
    id: visita.id,
    guideId: visita.guideId,
    scheduleId: visita.scheduleId,
    maxCapacity: visita.maxCapacity,
    guia,
    horario: aHorarioDTO(horario),
  }
}

/** DTO de frontera: bloque de trabajo con su estado y cupo para el guía. */
export interface BloqueTrabajoDTO {
  horario: HorarioDTO
  seleccionado: boolean
  maxCapacity: number | null
  tourId: number | null
}

/** Datos completos para la pantalla «Mi horario» del guía. */
export interface DatosBloquesTrabajoDTO {
  guia: GuiaOpcionDTO | null
  bloques: BloqueTrabajoDTO[]
}

export interface ErroresValidacionBloquesTrabajo {
  bloques?: string
  cupos?: Record<string, string>
}

export type ResultadoSeleccionBloquesTrabajo =
  | { ok: true; bloques: BloqueTrabajoDTO[] }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionBloquesTrabajo
    }
  | {
      ok: false
      codigo:
        | "guia_no_vinculado"
        | "duplicado"
        | "horario_no_existe"
      mensaje: string
    }

export function aBloqueTrabajoDTO(bloque: BloqueTrabajo): BloqueTrabajoDTO {
  return {
    horario: aHorarioDTO(bloque.horario),
    seleccionado: bloque.seleccionado,
    maxCapacity: bloque.maxCapacity,
    tourId: bloque.tourId,
  }
}

/** DTO publicado: tour con guía, horario, idiomas y ocupación de una fecha. */
export interface TourReservaDTO {
  id: number
  guideId: number
  maxCapacity: number
  guia: GuiaOpcionDTO
  horario: HorarioDTO
  idiomas: IdiomaDTO[]
  cupoOcupado: number
  cupoRestante: number
}

/** Datos publicados para la consulta de tours reservables. */
export interface DatosToursReservablesDTO {
  tours: TourReservaDTO[]
  idiomas: IdiomaDTO[]
}

export interface ConsultaToursReservablesDTO {
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string
  languageId: number
}

export interface ConsultaTourReservaDTO {
  tourId: number
  /** Fecha de visita `YYYY-MM-DD`. */
  visitDate: string
}

export function calcularCupoRestante(
  maxCapacity: number,
  cupoOcupado: number,
): number {
  const capacidad = Number.isFinite(maxCapacity) ? Math.floor(maxCapacity) : 0
  const ocupado = Number.isFinite(cupoOcupado)
    ? Math.max(0, Math.floor(cupoOcupado))
    : 0
  return Math.max(0, capacidad - ocupado)
}

export function aTourReservaDTO(visita: {
  id: number
  guideId: number
  maxCapacity: number
  guia: GuiaOpcionDTO
  horario: Horario
  idiomas: IdiomaDTO[]
  cupoOcupado: number
}): TourReservaDTO {
  return {
    id: visita.id,
    guideId: visita.guideId,
    maxCapacity: visita.maxCapacity,
    guia: visita.guia,
    horario: aHorarioDTO(visita.horario),
    idiomas: visita.idiomas.map(aIdiomaDTO),
    cupoOcupado: Math.max(0, Math.floor(visita.cupoOcupado)),
    cupoRestante: calcularCupoRestante(
      visita.maxCapacity,
      visita.cupoOcupado,
    ),
  }
}
