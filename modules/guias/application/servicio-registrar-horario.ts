import {
  MENSAJE_DUPLICADO,
  normalizarHorario,
  type HorarioSinId,
} from "../domain/horario"
import type { RegistrarHorario } from "../ports/in/registrar-horario"
import type { RepositorioHorarios } from "../ports/out/repositorio-horarios"
import {
  aHorarioDTO,
  type ErroresValidacionHorario,
  type ResultadoRegistroHorario,
} from "./dto"
import { esquemaRegistroHorario } from "./esquema-registro-horario"

export interface DependenciasServicioRegistrarHorario {
  repositorioHorarios: RepositorioHorarios
}

export class ServicioRegistrarHorario implements RegistrarHorario {
  constructor(
    private readonly dependencias: DependenciasServicioRegistrarHorario,
  ) {}

  async ejecutar(comando: unknown): Promise<ResultadoRegistroHorario> {
    const parseo = esquemaRegistroHorario.safeParse(comando)
    if (!parseo.success) {
      const errores: ErroresValidacionHorario = {}
      for (const issue of parseo.error.issues) {
        const campo = issue.path[0]
        if (campo === "day" && !errores.day) errores.day = issue.message
        if (campo === "startTime" && !errores.startTime) {
          errores.startTime = issue.message
        }
        if (campo === "endTime" && !errores.endTime) {
          errores.endTime = issue.message
        }
      }
      return {
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa los datos del horario.",
        errores,
      }
    }

    let nuevo: HorarioSinId
    try {
      nuevo = normalizarHorario(parseo.data)
    } catch (error) {
      return {
        ok: false,
        codigo: "validacion",
        mensaje:
          error instanceof Error ? error.message : "El horario no es válido.",
        errores: {},
      }
    }

    const repositorio = this.dependencias.repositorioHorarios
    if (await repositorio.existeDuplicado(nuevo)) {
      return { ok: false, codigo: "duplicado", mensaje: MENSAJE_DUPLICADO }
    }

    const creado = await repositorio.crear(nuevo)
    return { ok: true, horario: aHorarioDTO(creado) }
  }
}
