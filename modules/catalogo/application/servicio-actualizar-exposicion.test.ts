import { describe, expect, it, vi } from "vitest"
import {
  ErrorExposicionDuplicada,
  MENSAJE_EXPOSICION_DUPLICADA,
  MENSAJE_EXPOSICION_NO_ENCONTRADA,
  MENSAJE_RANGO_FECHAS_EXPOSICION,
  type DatosExposicion,
  type Exposicion,
} from "../domain/exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import { ServicioActualizarExposicion } from "./servicio-actualizar-exposicion"

const existente: Exposicion = {
  id: 1,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

type ActualizarExposicionMock = (
  id: number,
  datos: DatosExposicion,
) => Promise<Exposicion | null>

function crearRepositorio(opciones: {
  existente?: Exposicion | null
  actualizado?: Exposicion | null
  actualizar?: ActualizarExposicionMock
} = {}) {
  const actualizado =
    "actualizado" in opciones ? opciones.actualizado : existente
  const actualizar =
    opciones.actualizar ?? vi.fn(async () => actualizado ?? null)
  const repositorio: RepositorioGestionExposiciones = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => opciones.existente ?? null),
    crear: vi.fn(async () => existente),
    actualizar,
    eliminar: vi.fn(async () => ({ estado: "eliminado" as const })),
  }
  return { repositorio, actualizar }
}

describe("caso de uso actualizar exposición", () => {
  it("actualiza una exposición existente y permite guardar sin cambios", async () => {
    const { repositorio, actualizar } = crearRepositorio({
      existente,
      actualizado: existente,
    })
    const servicio = new ServicioActualizarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 1,
      title: existente.title,
      type: existente.type,
      startDate: existente.startDate,
      endDate: existente.endDate,
      ticketPrice: existente.ticketPrice,
    })

    expect(actualizar).toHaveBeenCalledWith(1, {
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    expect(resultado).toEqual({ ok: true, exposicion: existente })
  })

  it("rechaza cambios que violan las reglas de fechas", async () => {
    const { repositorio, actualizar } = crearRepositorio({ existente })
    const servicio = new ServicioActualizarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 1,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-06-30",
      endDate: "2026-03-15",
      ticketPrice: 25000,
    })

    expect(resultado).toMatchObject({
      ok: false,
      codigo: "validacion",
      errores: { endDate: MENSAJE_RANGO_FECHAS_EXPOSICION },
    })
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("informa si la exposición no existe o el id es inválido", async () => {
    const { repositorio } = crearRepositorio({ existente: null })
    const servicio = new ServicioActualizarExposicion({
      repositorioExposiciones: repositorio,
    })

    const inexistente = await servicio.ejecutar({
      id: 99,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    const idInvalido = await servicio.ejecutar({
      id: -1,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })

    expect(inexistente).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
    expect(idInvalido).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
  })

  it("informa no encontrado si desaparece al actualizar", async () => {
    const { repositorio } = crearRepositorio({
      existente,
      actualizado: null,
    })
    const servicio = new ServicioActualizarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 1,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_EXPOSICION_NO_ENCONTRADA,
    })
  })

  it("traduce conflictos únicos a duplicado", async () => {
    const actualizar = vi.fn(async () => {
      throw new ErrorExposicionDuplicada()
    })
    const { repositorio } = crearRepositorio({ existente, actualizar })
    const servicio = new ServicioActualizarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      id: 1,
      title: "Repetida",
      type: "permanent",
      startDate: "",
      endDate: "",
      ticketPrice: 0,
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_EXPOSICION_DUPLICADA,
    })
  })
})
