import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_GUIA_NO_ENCONTRADO,
  MENSAJE_IDIOMA_INVALIDO,
  MENSAJE_IDIOMAS_REQUERIDOS,
  type GuiaDetalle,
  type Idioma,
} from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { ServicioAsignarIdiomasGuia } from "./servicio-asignar-idiomas-guia"

const CATALOGO: Idioma[] = [
  { id: 1, tag: "en" },
  { id: 2, tag: "es" },
]

function crearRepositorio(iniciales: GuiaDetalle[]) {
  const guias = iniciales.map((guia) => ({
    ...guia,
    idiomas: [...guia.idiomas],
  }))

  const obtenerDetalle = vi.fn(async (id: number) => {
    const guia = guias.find((actual) => actual.id === id)
    return guia ? { ...guia, idiomas: [...guia.idiomas] } : null
  })
  const asignarIdiomas = vi.fn(
    async (guideId: number, languageIds: number[]) => {
      const guia = guias.find((actual) => actual.id === guideId)
      if (!guia) return
      for (const languageId of new Set(languageIds)) {
        if (guia.idiomas.some((idioma) => idioma.id === languageId)) continue
        const idioma = CATALOGO.find((item) => item.id === languageId)
        if (idioma) guia.idiomas.push(idioma)
      }
    },
  )

  const repositorio: RepositorioGuias = {
    listarDetalladas: vi.fn(async () => []),
    listarUsuariosCandidatos: vi.fn(async () => []),
    listarIdiomas: vi.fn(async () => CATALOGO),
    obtenerUsuario: vi.fn(async () => null),
    crear: vi.fn(async () => {
      throw new Error("No debería llamarse")
    }),
    obtenerDetalle,
    obtenerDetallePorUsuario: vi.fn(async () => null),
    asignarIdiomas,
    quitarIdioma: vi.fn(async () => false),
  }
  return { repositorio, guias, obtenerDetalle, asignarIdiomas }
}

function guiaBase(idiomas: Idioma[] = []): GuiaDetalle {
  return {
    id: 4,
    userId: 2,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "guia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas,
  }
}

describe("caso de uso asignar idiomas a un guía", () => {
  it("asigna varios idiomas del catálogo y devuelve el guía actualizado", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio([guiaBase()])
    const servicio = new ServicioAsignarIdiomasGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      guideId: 4,
      languageIds: [2, 1],
    })

    expect(resultado).toEqual({
      ok: true,
      guia: {
        id: 4,
        userId: 2,
        names: "Sofía",
        surnames: "Vargas",
        usuarioEmail: "guia@museoarte.local",
        usuarioNombre: "Sofía Vargas",
        idiomas: [
          { id: 2, tag: "es" },
          { id: 1, tag: "en" },
        ],
      },
    })
    expect(asignarIdiomas).toHaveBeenCalledWith(4, [2, 1])
  })

  it("no duplica cuando se repite el mismo idioma en la solicitud", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio([guiaBase()])
    const servicio = new ServicioAsignarIdiomasGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      guideId: 4,
      languageIds: [1, 1, 1],
    })

    expect(asignarIdiomas).toHaveBeenCalledWith(4, [1])
    expect(resultado.ok).toBe(true)
    if (!resultado.ok) return
    expect(resultado.guia.idiomas).toEqual([{ id: 1, tag: "en" }])
  })

  it("es idempotente si el idioma ya estaba asignado", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio([
      guiaBase([{ id: 1, tag: "en" }]),
    ])
    const servicio = new ServicioAsignarIdiomasGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      guideId: 4,
      languageIds: [1],
    })

    expect(resultado.ok).toBe(true)
    expect(asignarIdiomas).not.toHaveBeenCalled()
    if (!resultado.ok) return
    expect(resultado.guia.idiomas).toEqual([{ id: 1, tag: "en" }])
  })

  it("rechaza un guía inexistente", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio([])
    const servicio = new ServicioAsignarIdiomasGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      guideId: 99,
      languageIds: [1],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_encontrada",
      mensaje: MENSAJE_GUIA_NO_ENCONTRADO,
    })
    expect(asignarIdiomas).not.toHaveBeenCalled()
  })

  it("rechaza idiomas fuera del catálogo", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio([guiaBase()])
    const servicio = new ServicioAsignarIdiomasGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      guideId: 4,
      languageIds: [1, 999],
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_IDIOMA_INVALIDO,
      errores: { languageIds: MENSAJE_IDIOMA_INVALIDO },
    })
    expect(asignarIdiomas).not.toHaveBeenCalled()
  })

  it("exige al menos un idioma y un guía válido", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio([guiaBase()])
    const servicio = new ServicioAsignarIdiomasGuia({
      repositorioGuias: repositorio,
    })

    const vacio = await servicio.ejecutar({ guideId: 4, languageIds: [] })
    expect(vacio.ok).toBe(false)
    if (!vacio.ok && vacio.codigo === "validacion") {
      expect(vacio.errores.languageIds).toBe(MENSAJE_IDIOMAS_REQUERIDOS)
    }

    const sinGuia = await servicio.ejecutar({
      guideId: 0,
      languageIds: [1],
    })
    expect(sinGuia.ok).toBe(false)
    if (!sinGuia.ok && sinGuia.codigo === "validacion") {
      expect(sinGuia.errores.guideId).toBe(MENSAJE_GUIA_NO_ENCONTRADO)
    }
    expect(asignarIdiomas).not.toHaveBeenCalled()
  })
})
