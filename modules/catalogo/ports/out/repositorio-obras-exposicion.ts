// Puerto de salida: asociación N:M entre exposiciones y obras (`exhibitions_artworks`).
import type { ObraAsignada } from "../../domain/exposicion"

export type ResultadoAsignacionObrasRepositorio =
  | { estado: "asignado" }
  | { estado: "exposicion_no_encontrada" }
  | { estado: "obra_no_encontrada"; obraId: number }
  | { estado: "duplicado"; obraId: number }

export type ResultadoDesasignacionObraRepositorio =
  | { estado: "desasociado" }
  | { estado: "exposicion_no_encontrada" }
  | { estado: "obra_no_encontrada" }
  | { estado: "no_encontrado" }

export interface RepositorioObrasExposicion {
  listarAsignadas(exhibitionId: number): Promise<ObraAsignada[]>
  asignar(
    exhibitionId: number,
    artworkIds: number[],
  ): Promise<ResultadoAsignacionObrasRepositorio>
  desasignar(
    exhibitionId: number,
    artworkId: number,
  ): Promise<ResultadoDesasignacionObraRepositorio>
}
