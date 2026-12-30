import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_ANIO_OBRA_INVALIDO,
  MENSAJE_MUSEO_OBRA_NO_EXISTE,
  MENSAJE_MUSEO_OBRA_REQUERIDO,
  MENSAJE_NOMBRE_OBRA_REQUERIDO,
  MENSAJE_PROPIEDAD_OBRA_INVALIDA,
  MENSAJE_TIPO_OBRA_INVALIDO,
  MENSAJE_UBICACION_OBRA_NO_EXISTE,
  MENSAJE_UBICACION_OBRA_REQUERIDA,
  MENSAJE_VALOR_ASEGURADO_INVALIDO,
  type DatosNuevaObra,
  type ObraInventario,
} from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { ServicioRegistrarObra } from "./servicio-registrar-obra"

const comandoBase = {
  name: "  Amanecer sobre la ciénaga  ",
  author: "  Camila Rendón  ",
  type: "painting",
  artisticMovement: "  Impresionismo  ",
  conservationStatus: "  Excelente  ",
  creationYear: 1897,
  displayDate: "2026-02-01",
  insuredValue: 900000,
  isOwned: true,
  locationId: 1,
  ownerMuseumId: null,
}

function crearRepositorio(opciones?: {
  existeUbicacion?: boolean
  existeMuseoExterno?: boolean
}) {
  const crear = vi.fn(async (datos: DatosNuevaObra): Promise<ObraInventario> => ({
    id: 31,
    name: datos.name,
    author: datos.author,
    type: datos.type,
    artisticMovement: datos.artisticMovement,
    creationYear: datos.creationYear,
    conservationStatus: datos.conservationStatus,
    displayDate: datos.displayDate,
    insuredValue: datos.insuredValue,
    isOwned: datos.isOwned,
    location: { id: datos.locationId, name: "Sala Principal" },
    ownerMuseum:
      datos.ownerMuseumId === null
        ? null
        : { id: datos.ownerMuseumId, name: "Museo Nacional" },
  }))
  const existeUbicacion = vi.fn(
    async () => opciones?.existeUbicacion ?? true,
  )
  const existeMuseoExterno = vi.fn(
    async () => opciones?.existeMuseoExterno ?? true,
  )
  const repositorio: RepositorioObras = {
    listar: vi.fn(async () => []),
    listarEnTransito: vi.fn(async () => []),
    obtenerPorId: vi.fn(async () => null),
    existeUbicacion,
    existeMuseoExterno,
    crear,
    actualizar: vi.fn(async () => null),
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
    reubicarEnTransito: vi.fn(async () => ({
      estado: "obra_no_encontrada" as const,
    })),
  }
  return { repositorio, crear, existeUbicacion, existeMuseoExterno }
}

describe("caso de uso registrar obra", () => {
  it("registra una obra propia recortando espacios y sin museo externo", async () => {
    const { repositorio, crear, existeUbicacion, existeMuseoExterno } =
      crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar(comandoBase)

    expect(existeUbicacion).toHaveBeenCalledWith(1)
    expect(existeMuseoExterno).not.toHaveBeenCalled()
    expect(crear).toHaveBeenCalledWith({
      name: "Amanecer sobre la ciénaga",
      author: "Camila Rendón",
      type: "painting",
      artisticMovement: "Impresionismo",
      conservationStatus: "Excelente",
      creationYear: 1897,
      displayDate: "2026-02-01",
      insuredValue: 900000,
      isOwned: true,
      locationId: 1,
      ownerMuseumId: null,
    })
    expect(resultado).toEqual({
      ok: true,
      obra: {
        id: 31,
        name: "Amanecer sobre la ciénaga",
        author: "Camila Rendón",
        type: "painting",
        artisticMovement: "Impresionismo",
        creationYear: 1897,
        conservationStatus: "Excelente",
        displayDate: "2026-02-01",
        insuredValue: 900000,
        isOwned: true,
        location: { id: 1, name: "Sala Principal" },
        ownerMuseum: null,
      },
    })
  })

  it("registra una obra prestada con museo externo existente", async () => {
    const { repositorio, crear, existeMuseoExterno } = crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      isOwned: false,
      ownerMuseumId: 5,
      displayDate: "",
    })

    expect(existeMuseoExterno).toHaveBeenCalledWith(5)
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({
        isOwned: false,
        ownerMuseumId: 5,
        displayDate: null,
      }),
    )
    expect(resultado.ok).toBe(true)
  })

  it("permite valor asegurado 0 y obras sin fecha de exhibición", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      insuredValue: 0,
      displayDate: undefined,
    })

    expect(resultado.ok).toBe(true)
    expect(crear).toHaveBeenCalledWith(
      expect.objectContaining({ insuredValue: 0, displayDate: null }),
    )
  })

  it("rechaza campos obligatorios vacíos y tipo inválido", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      name: "   ",
      type: "installation",
      locationId: null,
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.name).toBe(MENSAJE_NOMBRE_OBRA_REQUERIDO)
    expect(resultado.errores.type).toBe(MENSAJE_TIPO_OBRA_INVALIDO)
    expect(resultado.errores.locationId).toBe(MENSAJE_UBICACION_OBRA_REQUERIDA)
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza año fuera de rango y valor asegurado negativo", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      creationYear: 0,
      insuredValue: -1,
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.creationYear).toBe(MENSAJE_ANIO_OBRA_INVALIDO)
    expect(resultado.errores.insuredValue).toBe(
      MENSAJE_VALOR_ASEGURADO_INVALIDO,
    )
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza obra propia con museo externo y obra prestada sin museo", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const propiaConMuseo = await servicio.ejecutar({
      ...comandoBase,
      isOwned: true,
      ownerMuseumId: 5,
    })
    const prestadaSinMuseo = await servicio.ejecutar({
      ...comandoBase,
      isOwned: false,
      ownerMuseumId: null,
    })

    expect(propiaConMuseo.ok).toBe(false)
    if (!propiaConMuseo.ok && propiaConMuseo.codigo === "validacion") {
      expect(propiaConMuseo.errores.ownerMuseumId).toBe(
        MENSAJE_PROPIEDAD_OBRA_INVALIDA,
      )
    }
    expect(prestadaSinMuseo.ok).toBe(false)
    if (!prestadaSinMuseo.ok && prestadaSinMuseo.codigo === "validacion") {
      expect(prestadaSinMuseo.errores.ownerMuseumId).toBe(
        MENSAJE_MUSEO_OBRA_REQUERIDO,
      )
    }
    expect(crear).not.toHaveBeenCalled()
  })

  it("rechaza ubicación o museo externo inexistentes", async () => {
    const { repositorio, crear } = crearRepositorio({
      existeUbicacion: false,
      existeMuseoExterno: false,
    })
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const sinUbicacion = await servicio.ejecutar(comandoBase)
    expect(sinUbicacion.ok).toBe(false)
    if (!sinUbicacion.ok && sinUbicacion.codigo === "validacion") {
      expect(sinUbicacion.errores.locationId).toBe(
        MENSAJE_UBICACION_OBRA_NO_EXISTE,
      )
    }

    const { repositorio: repo2, crear: crear2 } = crearRepositorio({
      existeMuseoExterno: false,
    })
    const servicio2 = new ServicioRegistrarObra({
      repositorioObras: repo2,
    })
    const sinMuseo = await servicio2.ejecutar({
      ...comandoBase,
      isOwned: false,
      ownerMuseumId: 99,
    })
    expect(sinMuseo.ok).toBe(false)
    if (!sinMuseo.ok && sinMuseo.codigo === "validacion") {
      expect(sinMuseo.errores.ownerMuseumId).toBe(MENSAJE_MUSEO_OBRA_NO_EXISTE)
    }

    expect(crear).not.toHaveBeenCalled()
    expect(crear2).not.toHaveBeenCalled()
  })

  it("rechaza fecha de exhibición inválida", async () => {
    const { repositorio, crear } = crearRepositorio()
    const servicio = new ServicioRegistrarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      displayDate: "2026-02-30",
    })

    expect(resultado.ok).toBe(false)
    if (!resultado.ok && resultado.codigo === "validacion") {
      expect(resultado.errores.displayDate).toBeDefined()
    }
    expect(crear).not.toHaveBeenCalled()
  })
})
