import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
  MENSAJE_IDIOMA_NO_EXISTE,
  MENSAJE_IDIOMA_REQUERIDO,
  MENSAJE_IDIOMA_YA_ASIGNADO,
  type GuiaDetalle,
  type Idioma,
} from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { ServicioAgregarIdiomaGuia } from "./servicio-agregar-idioma-guia"

const CATALOGO: Idioma[] = [
  { id: 1, tag: "en" },
  { id: 2, tag: "es" },
]

function crearRepositorio(idiomasIniciales: Idioma[] = [{ id: 2, tag: "es" }]) {
  const idiomas = [...idiomasIniciales]
  const guia: GuiaDetalle = {
    id: 4,
    userId: 10,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "sofia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas,
  }
  const obtenerDetallePorUsuario = vi.fn(async (userId: number) =>
    userId === guia.userId
      ? { ...guia, idiomas: [...guia.idiomas] }
      : null,
  )
  const listarIdiomas = vi.fn(async () => CATALOGO)
  const asignarIdiomas = vi.fn(
    async (guideId: number, languageIds: number[]) => {
      if (guideId !== guia.id) return
      for (const languageId of languageIds) {
        if (guia.idiomas.some((idioma) => idioma.id === languageId)) continue
        const idioma = CATALOGO.find((item) => item.id === languageId)
        if (idioma) guia.idiomas.push(idioma)
      }
    },
  )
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
    asignarIdiomas,
    quitarIdioma: vi.fn(async () => false),
  }
  return { repositorio, asignarIdiomas, obtenerDetallePorUsuario }
}

describe("caso de uso agregar idioma de trabajo", () => {
  it("añade un idioma del catálogo no asignado al guía de la sesión", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio()
    const servicio = new ServicioAgregarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 1 })

    expect(asignarIdiomas).toHaveBeenCalledWith(4, [1])
    expect(resultado).toEqual({ ok: true, idioma: { id: 1, tag: "en" } })
  })

  it("rechaza un idioma ya asignado sin duplicar", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio()
    const servicio = new ServicioAgregarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 2 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "duplicado",
      mensaje: MENSAJE_IDIOMA_YA_ASIGNADO,
    })
    expect(asignarIdiomas).not.toHaveBeenCalled()
  })

  it("rechaza un idioma inexistente en el catálogo", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio()
    const servicio = new ServicioAgregarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10, { languageId: 99 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "validacion",
      mensaje: MENSAJE_IDIOMA_NO_EXISTE,
      errores: { languageId: MENSAJE_IDIOMA_NO_EXISTE },
    })
    expect(asignarIdiomas).not.toHaveBeenCalled()
  })

  it("rechaza si el usuario no tiene registro de guía", async () => {
    const { repositorio, asignarIdiomas } = crearRepositorio()
    const servicio = new ServicioAgregarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(99, { languageId: 1 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_vinculado",
      mensaje: MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
    })
    expect(asignarIdiomas).not.toHaveBeenCalled()
  })

  it("rechaza ids inválidos sin consultar el repositorio", async () => {
    const { repositorio, obtenerDetallePorUsuario } = crearRepositorio()
    const servicio = new ServicioAgregarIdiomaGuia({ repositorioGuias: repositorio })

    for (const comando of [
      { languageId: "1" },
      { languageId: 0 },
      { languageId: -2 },
      { languageId: 1.5 },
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

  it("rechaza un usuario inválido sin consultar el repositorio", async () => {
    const { repositorio, obtenerDetallePorUsuario } = crearRepositorio()
    const servicio = new ServicioAgregarIdiomaGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(0, { languageId: 1 })

    expect(resultado).toEqual({
      ok: false,
      codigo: "guia_no_vinculado",
      mensaje: MENSAJE_GUIA_NO_VINCULADO_IDIOMAS,
    })
    expect(obtenerDetallePorUsuario).not.toHaveBeenCalled()
  })
})
