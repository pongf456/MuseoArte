import { describe, expect, it, vi } from "vitest"
import type {
  DatosGuia,
  EstadoUsuarioGuia,
  Guia,
} from "../domain/guia"
import {
  MENSAJE_APELLIDOS_REQUERIDOS,
  MENSAJE_NOMBRES_REQUERIDOS,
  MENSAJE_USUARIO_INACTIVO,
  MENSAJE_USUARIO_NO_EXISTE,
  MENSAJE_USUARIO_REQUERIDO,
  MENSAJE_USUARIO_YA_ES_GUIA,
} from "../domain/guia"
import type { RepositorioGuias } from "../ports/out/repositorio-guias"
import { ServicioRegistrarGuia } from "./servicio-registrar-guia"

function crearRepositorio(usuarios: EstadoUsuarioGuia[]) {
  const guias: Guia[] = []
  let siguienteId = 100

  const obtenerUsuario = vi.fn(async (id: number) =>
    usuarios.find((usuario) => usuario.id === id) ?? null,
  )
  const crear = vi.fn(async (datos: DatosGuia): Promise<Guia> => {
    const nuevo = { ...datos, id: siguienteId++ }
    guias.push(nuevo)
    return nuevo
  })

  const repositorio: RepositorioGuias = {
    listarDetalladas: vi.fn(async () => []),
    listarUsuariosCandidatos: vi.fn(async () => []),
    listarIdiomas: vi.fn(async () => []),
    obtenerUsuario,
    crear,
    obtenerDetalle: vi.fn(async () => null),
    obtenerDetallePorUsuario: vi.fn(async () => null),
    asignarIdiomas: vi.fn(async () => {}),
    quitarIdioma: vi.fn(async () => false),
  }
  return { repositorio, usuarios, guias, obtenerUsuario, crear }
}

const usuarioActivo: EstadoUsuarioGuia = {
  id: 2,
  email: "guia@museoarte.local",
  fullName: "Sofía Vargas Mendoza",
  activo: true,
  yaEsGuia: false,
}

describe("caso de uso registrar guía", () => {
  it("registra un guía válido con usuario activo sin guía", async () => {
    const { repositorio, crear } = crearRepositorio([usuarioActivo])
    const servicio = new ServicioRegistrarGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      userId: 2,
      names: " Sofía ",
      surnames: " Vargas Mendoza ",
    })

    expect(resultado).toEqual({
      ok: true,
      guia: {
        id: 100,
        userId: 2,
        names: "Sofía",
        surnames: "Vargas Mendoza",
        usuarioEmail: "guia@museoarte.local",
        usuarioNombre: "Sofía Vargas Mendoza",
        idiomas: [],
      },
    })
    expect(crear).toHaveBeenCalledWith({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas Mendoza",
    })
  })

  it("rechaza un usuario que ya es guía y no crea el registro", async () => {
    const { repositorio, crear } = crearRepositorio([
      { ...usuarioActivo, yaEsGuia: true },
    ])
    const servicio = new ServicioRegistrarGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "usuario_ya_es_guia",
      mensaje: MENSAJE_USUARIO_YA_ES_GUIA,
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza un usuario inactivo y no crea el registro", async () => {
    const { repositorio, crear } = crearRepositorio([
      { ...usuarioActivo, activo: false },
    ])
    const servicio = new ServicioRegistrarGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      userId: 2,
      names: "Sofía",
      surnames: "Vargas",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "usuario_inactivo",
      mensaje: MENSAJE_USUARIO_INACTIVO,
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza un usuario inexistente", async () => {
    const { repositorio, crear } = crearRepositorio([])
    const servicio = new ServicioRegistrarGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      userId: 99,
      names: "Sofía",
      surnames: "Vargas",
    })

    expect(resultado).toEqual({
      ok: false,
      codigo: "usuario_no_existe",
      mensaje: MENSAJE_USUARIO_NO_EXISTE,
    })
    expect(crear).not.toHaveBeenCalled()
  })

  it("exige usuario, nombres y apellidos con errores por campo", async () => {
    const { repositorio, crear, obtenerUsuario } = crearRepositorio([
      usuarioActivo,
    ])
    const servicio = new ServicioRegistrarGuia({
      repositorioGuias: repositorio,
    })

    const resultado = await servicio.ejecutar({
      names: "   ",
      surnames: "",
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.userId).toBe(MENSAJE_USUARIO_REQUERIDO)
    expect(resultado.errores.names).toBe(MENSAJE_NOMBRES_REQUERIDOS)
    expect(resultado.errores.surnames).toBe(MENSAJE_APELLIDOS_REQUERIDOS)
    expect(obtenerUsuario).not.toHaveBeenCalled()
    expect(crear).not.toHaveBeenCalled()
  })
})
