import type {
  BloqueTrabajoDTO,
  ErroresValidacionBloquesTrabajo,
} from "@/modules/guias/application"

export type ResultadoSeleccionBloquesTrabajoUI =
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
        | "sin_permiso"
        | "error"
      mensaje: string
    }
