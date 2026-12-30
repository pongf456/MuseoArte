import { describe, expect, it, vi } from "vitest"
import type { GuiaDetalle, Idioma } from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { ServicioConsultarIdiomasGuia } from "./servicio-consultar-idiomas-guia"

const CATALOGO: Idioma[] = [
  { id: 1, tag: "en" },
  { id: 2, tag: "es" },
  { id: 3, tag: "fr" },
]

const GUIAS: GuiaDetalle[] = [
  {
    id: 4,
    userId: 10,
    names: "Sofía",
    surnames: "Vargas",
    usuarioEmail: "sofia@museoarte.local",
    usuarioNombre: "Sofía Vargas",
    idiomas: [{ id: 2, tag: "es" }],
  },
  {
    id: 5,
    userId: 11,
    names: "Mateo",
    surnames: "Ruiz",
    usuarioEmail: "mateo@museoarte.local",
    usuarioNombre: "Mateo Ruiz",
    idiomas: [{ id: 1, tag: "en" }],
  },
]

function crearRepositorio(guias: GuiaDetalle[] = GUIAS) {
  const obtenerDetallePorUsuario = vi.fn(async (userId: number) => {
    const guia = guias.find((actual) => actual.userId === userId)
    return guia ? { ...guia, idiomas: [...guia.idiomas] } : null
  })
  const listarIdiomas = vi.fn(async () => CATALOGO)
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
    quitarIdioma: vi.fn(async () => false),
  }
  return { repositorio, obtenerDetallePorUsuario, listarIdiomas }
}

describe("caso de uso consultar idiomas del guía", () => {
  it("lista solo los idiomas propios y el catálogo no asignado", async () => {
    const { repositorio, obtenerDetallePorUsuario } = crearRepositorio()
    const servicio = new ServicioConsultarIdiomasGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10)

    expect(obtenerDetallePorUsuario).toHaveBeenCalledWith(10)
    expect(resultado).toEqual({
      guia: { id: 4, names: "Sofía", surnames: "Vargas" },
      idiomas: [{ id: 2, tag: "es" }],
      disponibles: [
        { id: 1, tag: "en" },
        { id: 3, tag: "fr" },
      ],
    })
  })

  it("devuelve estado sin guía vinculado cuando el usuario no tiene registro", async () => {
    const { repositorio, listarIdiomas } = crearRepositorio()
    const servicio = new ServicioConsultarIdiomasGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(99)

    expect(resultado).toEqual({ guia: null, idiomas: [], disponibles: [] })
    expect(listarIdiomas).not.toHaveBeenCalled()
  })

  it("devuelve estado vacío coherente si el guía no tiene idiomas asignados", async () => {
    const { repositorio } = crearRepositorio([
      { ...GUIAS[0], idiomas: [] },
    ])
    const servicio = new ServicioConsultarIdiomasGuia({ repositorioGuias: repositorio })

    const resultado = await servicio.ejecutar(10)

    expect(resultado.idiomas).toEqual([])
    expect(resultado.disponibles).toEqual(CATALOGO)
  })

  it("devuelve estado vacío y no consulta el repositorio con usuario inválido", async () => {
    const { repositorio, obtenerDetallePorUsuario } = crearRepositorio()
    const servicio = new ServicioConsultarIdiomasGuia({ repositorioGuias: repositorio })

    expect(await servicio.ejecutar(0)).toEqual({
      guia: null,
      idiomas: [],
      disponibles: [],
    })
    expect(await servicio.ejecutar(Number.NaN)).toEqual({
      guia: null,
      idiomas: [],
      disponibles: [],
    })
    expect(obtenerDetallePorUsuario).not.toHaveBeenCalled()
  })
})
