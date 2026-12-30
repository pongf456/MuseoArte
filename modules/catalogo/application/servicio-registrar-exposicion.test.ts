import { describe, expect, it, vi } from "vitest"
import {
  ErrorExposicionDuplicada,
  MENSAJE_EXPOSICION_DUPLICADA,
  MENSAJE_FECHAS_PERMANENTE,
  MENSAJE_PRECIO_EXPOSICION_INVALIDO,
  MENSAJE_RANGO_FECHAS_EXPOSICION,
  type Exposicion,
} from "../domain/exposicion"
import type { RepositorioGestionExposiciones } from "../ports/out/repositorio-gestion-exposiciones"
import { ServicioRegistrarExposicion } from "./servicio-registrar-exposicion"

const permanente: Exposicion = {
  id: 1,
  title: "Colección permanente",
  type: "permanent",
  startDate: null,
  endDate: null,
  ticketPrice: 0,
}

const temporal: Exposicion = {
  id: 2,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

function crearRepositorio(crear = vi.fn(async () => permanente)) {
  const repositorio: RepositorioGestionExposiciones = {
    listar: vi.fn(async () => []),
    obtener: vi.fn(async () => null),
    crear,
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "eliminado" as const })),
  }
  return { repositorio, crear }
}

describe("caso de uso registrar exposición", () => {
  it("registra una exposición permanente sin fechas", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      title: "  Colección permanente  ",
      type: "permanent",
      startDate: "",
      endDate: "",
      ticketPrice: 0,
    })

    expect(crear).toHaveBeenCalledWith({
      title: "Colección permanente",
      type: "permanent",
      startDate: null,
      endDate: null,
      ticketPrice: 0,
    })
    expect(resultado).toEqual({ ok: true, exposicion: permanente })
  })

  it("registra una exposición temporal con fechas válidas", async () => {
    const crear = vi.fn(async () => temporal)
    const { repositorio } = crearRepositorio(crear)
    const servicio = new ServicioRegistrarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })

    expect(crear).toHaveBeenCalledWith({
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
    })
    expect(resultado).toEqual({ ok: true, exposicion: temporal })
  })

  it("rechaza permanente con fechas, temporal con rango inválido y precio negativo", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarExposicion({
      repositorioExposiciones: repositorio,
    })

    const conFechas = await servicio.ejecutar({
      title: "Permanente",
      type: "permanent",
      startDate: "2026-01-01",
      endDate: "",
      ticketPrice: 0,
    })
    const rangoInvalido = await servicio.ejecutar({
      title: "Temporal",
      type: "temporary",
      startDate: "2026-06-30",
      endDate: "2026-06-30",
      ticketPrice: 100,
    })
    const precioNegativo = await servicio.ejecutar({
      title: "Precio",
      type: "permanent",
      startDate: "",
      endDate: "",
      ticketPrice: -1,
    })

    expect(conFechas).toMatchObject({
      ok: false,
      codigo: "validacion",
      errores: { startDate: MENSAJE_FECHAS_PERMANENTE },
    })
    expect(rangoInvalido).toMatchObject({
      ok: false,
      codigo: "validacion",
      errores: { endDate: MENSAJE_RANGO_FECHAS_EXPOSICION },
    })
    expect(precioNegativo).toMatchObject({
      ok: false,
      codigo: "validacion",
      errores: { ticketPrice: MENSAJE_PRECIO_EXPOSICION_INVALIDO },
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("traduce el conflicto único de persistencia a duplicado", async () => {
    const crear = vi.fn(async () => {
      throw new ErrorExposicionDuplicada()
    })
    const { repositorio } = crearRepositorio(crear)
    const servicio = new ServicioRegistrarExposicion({
      repositorioExposiciones: repositorio,
    })

    const resultado = await servicio.ejecutar({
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

  it("propaga errores inesperados de persistencia", async () => {
    const crear = vi.fn(async () => {
      throw new Error("Falta DATABASE_URL")
    })
    const { repositorio } = crearRepositorio(crear)
    const servicio = new ServicioRegistrarExposicion({
      repositorioExposiciones: repositorio,
    })

    await expect(
      servicio.ejecutar({
        title: "Error",
        type: "permanent",
        startDate: "",
        endDate: "",
        ticketPrice: 0,
      }),
    ).rejects.toThrow("Falta DATABASE_URL")
  })
})
