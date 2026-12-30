import type {
  ErroresValidacionVisitaGuiada,
  VisitaGuiadaDTO,
} from "@/modules/guias/application"

export type ResultadoProgramarVisitaGuiadaUI =
  | { ok: true; visita: VisitaGuiadaDTO }
  | {
      ok: false
      codigo: "validacion"
      mensaje: string
      errores: ErroresValidacionVisitaGuiada
    }
  | {
      ok: false
      codigo:
        | "duplicado"
        | "guia_no_encontrado"
        | "horario_no_encontrado"
        | "sin_permiso"
        | "error"
      mensaje: string
    }
