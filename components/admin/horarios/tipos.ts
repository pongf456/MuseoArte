import type { ErroresValidacionHorario, HorarioDTO } from "@/modules/guias/application"

export type ResultadoRegistroHorarioUI =
  | { ok: true; horario: HorarioDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionHorario
    }
  | {
      ok: false
      codigo: "duplicado" | "sin_permiso" | "error"
      mensaje: string
    }
