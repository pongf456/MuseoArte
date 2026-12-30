import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
  MENSAJE_IDIOMA_NO_ASIGNADO,
  MENSAJE_IDIOMA_NO_EXISTE,
  MENSAJE_IDIOMA_REQUERIDO,
  type GuiaDetalle,
  type Idioma,
} from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { ServicioEliminarIdiomaGuia } from "./servicio-eliminar-idioma-guia"

const CATALOGO: Idioma[] = [
  { id: 1, tag: "en" },
  { id: 2, tag: "es" },
]

function crearRepositorio(idiomasIniciales: Idioma[] = [{ id: 2, tag: "es" }]) {
  const guia: GuiaDetalle = {
    id: 4,
    userId: 10,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "sofia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas: [...idiomasIniciales],
  }
  const obtenerDetallePorUsuario = vi.fn(async (userId: number) =>
    userId === guia.userId
      ? { ...guia, idiomas: [...guia.idiomas] }
      : null,
  )
  const listarIdiomas = vi.fn(async () => CATALOGO)
  const quitarIdioma = vi.fn(async (guideId: number, languageId: number) => {
    if (guideId !== guia.id) return false
    const indice = guia.idiomas.findIndex((idioma) => idioma.id === languageId)
    if (indice === -1) return false
    guia.idiomas.splice(indice, 1)
    return true
  })
  const repositorio: RepositorioGuias = {
    listarDetalladas: vi.fn(async () => []),
    listarUsuariosCandidatos: vi.fn(async () => []),
    listarIdiomas,
    obtenerUsuario: vi.fn(async () => null),
    crear: vi.fn(async () => {
      throw new Error("No debería llamarse")
    }),
    obtenerDetalle: vi.fn(async () => null),
    obtenerDetallePorUsuario,
    asignarIdiomas: vi.fn(async () => {}),
    quitarIdioma,
  }
  return { repositorio, quitarIdioma, obtenerDetallePorUsuario, guia }
}

describe("caso de uso eliminar idioma de trabajo", () => {
  it("elimina un idioma asignado al guía de la sesión", async () => {
    const { repositorio, quitarIdioma, guia } = crearRepositorio()
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 2 })

    expect(quitarIdioma).toHaveBeenCalledWith(4, 2)
    expect(resultado).toEqual({ ok: true, languageId: 2 })
    expect(guia.idiomas).toEqual([])
  })

  it("rechaza un idioma no asignado al guía con mensaje claro", async () => {
    const { repositorio, quitarIdioma } = crearRepositorio()
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 1 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_asignado",
      mensaje: MENSAJE_IDIOMA_NO_ASIGNADO,
    })
    expect(quitarIdioma).not.toHaveBeenCalled()
  })

  it("rechaza un idioma inexistente en el catálogo", async () => {
    const { repositorio, quitarIdioma } = crearRepositorio()
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 99 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_IDIOMA_NO_EXISTE,
      errores: { languageId: MENSAJE_IDIOMA_NO_EXISTE },
    })
    expect(quitarIdioma).not.toHaveBeenCalled()
  })

  it("rechaza si el usuario no tiene registro de guía", async () => {
    const { repositorio, quitarIdioma } = crearRepositorio()
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(99, { languageId: 2 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_vinculado",
      mensaje: MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
    })
    expect(quitarIdioma).not.toHaveBeenCalled()
  })

  it("informa no asignado si la fila ya no existe al eliminar", async () => {
    const { repositorio } = crearRepositorio()
    vi.mocked(repositorio.quitarIdioma).mockResolvedValue(false)
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 2 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "no_asignado",
      mensaje: MENSAJE_IDIOMA_NO_ASIGNADO,
    })
  })

  it("rechaza ids inválidos sin consultar el repositorio", async () => {
    const { repositorio, obtenerDetallePorUsuario } = crearRepositorio()
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    for (const comando of [
      { languageId: "2" },
      { languageId: 0 },
      { languageId: -1 },
      {},
      null,
    ]) {
      const resultado = await servicio.ejecutar(10, comando)
      expect(resultado).toEqual({
        ok: false,
        codigo: "validacion",
        mensaje: "Revisa el idioma seleccionado.",
        errores: { languageId: MENSAJE_IDIOMA_REQUERIDO },
      })
    }
    expect(obtenerDetallePorUsuario).not.toHaveBeenCalled()
  })

  it("rechaza usuario inválido sin consultar el repositorio", async () => {
    const { repositorio, obtenerDetallePorUsuario } = crearRepositorio()
    const servicio = new ServicioEliminarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(Number.NaN, { languageId: 2 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_vinculado",
      mensaje: MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
    })
    expect(obtenerDetallePorUsuario).not.toHaveBeenCalled()
  })
})
