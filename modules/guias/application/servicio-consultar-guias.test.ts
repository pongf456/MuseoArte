import { describe, expect, it, vi } from "vitest"
import type {
  GuiaDetalle,
  Idioma,
  UsuarioCandidato,
} from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { ServicioConsultarGuias } from "./servicio-consultar-guias"

function crearRepositorio(datos: {
  guias: GuiaDetalle[]
  usuariosCandidatos: UsuarioCandidato[]
  idiomas: Idioma[]
}): RepositorioGuias {
  return {
    listarDetalladas: vi.fn(async () => datos.guias),
    listarUsuariosCandidatos: vi.fn(async () => datos.usuariosCandidatos),
    listarIdiomas: vi.fn(async () => datos.idiomas),
    obtenerUsuario: vi.fn(async () => null),
    crear: vi.fn(async () => throwSinUso()),
    obtenerDetalle: vi.fn(async () => null),
    obtenerDetallePorUsuario: vi.fn(async () => null),
    asignarIdiomas: vi.fn(async () => {}),
    quitarIdioma: vi.fn(async () => false),
  }
}

function throwSinUso(): never {
  throw new Error("No debería llamarse")
}

describe("caso de uso consultar guías", () => {
  it("devuelve guías ordenados con usuario e idiomas, candidatos e idiomas", async () => {
    const repositorio = crearRepositorio({
      guias: [
        {
          id: 2,
          userId: 5,
          names: "Ana",
          surnames: "Zapata",
          usuarioEmail: "ana@museoarte.local",
          usuarioNombre: "Ana Zapata",
          idiomas: [
            { id: 1, tag: "en" },
            { id: 2, tag: "es" },
          ],
        },
        {
          id: 1,
          userId: 4,
          names: "Luis",
          surnames: "Álvarez",
          usuarioEmail: "luis@museoarte.local",
          usuarioNombre: "Luis Álvarez",
          idiomas: [],
        },
      ],
      usuariosCandidatos: [
        { id: 7, email: "candidato@museoarte.local", fullName: "Candidato" },
      ],
      idiomas: [
        { id: 2, tag: "es" },
        { id: 1, tag: "en" },
      ],
    })
    const servicio = new ServicioConsultarGuias({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar()

    expect(resultado.guias.map((guia) => guia.id)).toEqual([1, 2])
    expect(resultado.guias[0]).toEqual({
      id: 1,
      userId: 4,
      names: "Luis",
      surnames: "Álvarez",
      usuarioEmail: "luis@museoarte.local",
      usuarioNombre: "Luis Álvarez",
      idiomas: [],
    })
    expect(resultado.guias[1].idiomas).toEqual([
      { id: 1, tag: "en" },
      { id: 2, tag: "es" },
    ])
    expect(resultado.usuariosCandidatos).toEqual([
      { id: 7, email: "candidato@museoarte.local", fullName: "Candidato" },
    ])
    expect(resultado.idiomas).toEqual([
      { id: 2, tag: "es" },
      { id: 1, tag: "en" },
    ])
  })

  it("devuelve listas vacías cuando no hay datos", async () => {
    const servicio = new ServicioConsultarGuias({
      repositorioGuias: crearRepositorio({
        guias: [],
        usuariosCandidatos: [],
        idiomas: [],
      }),
    })

    await expect(servicio.ejecutar()).resolves.toEqual({
      guias: [],
      usuariosCandidatos: [],
      idiomas: [],
    })
  })
})
