import { describe, expect, it, vi } from "vitest"
import {
  MENSAJE_ANIO_OBRA_INVALIDO,
  MENSAJE_MUSEO_OBRA_NO_EXISTE,
  MENSAJE_MUSEO_OBRA_REQUERIDO,
  MENSAJE_OBRA_NO_ENCONTRADA,
  MENSAJE_PROPIEDAD_OBRA_INVALIDA,
  MENSAJE_TIPO_OBRA_INVALIDO,
  MENSAJE_UBICACION_OBRA_NO_EXISTE,
  MENSAJE_UBICACION_OBRA_REQUERIDA,
  MENSAJE_VALOR_ASEGURADO_INVALIDO,
  type DatosNuevaObra,
  type ObraInventario,
} from "../domain/obra"
import type { RepositorioObras } from "../ports/out/repositorio-obras"
import { ServicioActualizarObra } from "./servicio-actualizar-obra"

const comandoBase = {
  id: 31,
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

const obraExistente: ObraInventario = {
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
}

function crearRepositorio(opciones?: {
  existe?: boolean
  existeUbicacion?: boolean
  existeMuseoExterno?: boolean
  actualizarDevuelveNull?: boolean
}) {
  const actualizar = vi.fn(
    async (
      id: number,
      datos: DatosNuevaObra,
    ): Promise<ObraInventario | null> => {
      if (opciones?.actualizarDevuelveNull) return null
      return {
        ...obraExistente,
        id,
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
      }
    },
  )
  const existeUbicacion = vi.fn(
    async () => opciones?.existeUbicacion ?? true,
  )
  const existeMuseoExterno = vi.fn(
    async () => opciones?.existeMuseoExterno ?? true,
  )
  const obtenerPorId = vi.fn(async () =>
    opciones?.existe === false ? null : { ...obraExistente, exposiciones: [], prestamos: [] },
  )
  const repositorio: RepositorioObras = {
    listar: vi.fn(async () => []),
    listarEnTransito: vi.fn(async () => []),
    obtenerPorId,
    existeUbicacion,
    existeMuseoExterno,
    crear: vi.fn(async () => {
      throw new Error("No usado en esta prueba")
    }),
    actualizar,
    eliminar: vi.fn(async () => ({ estado: "no_encontrado" as const })),
    reubicarEnTransito: vi.fn(async () => ({
      estado: "obra_no_encontrada" as const,
    })),
  }
  return {
    repositorio,
    actualizar,
    existeUbicacion,
    existeMuseoExterno,
    obtenerPorId,
  }
}

describe("caso de uso actualizar obra", () => {
  it("actualiza una obra propia recortando espacios y sin museo externo", async () => {
    const { repositorio, actualizar, existeUbicacion, existeMuseoExterno } =
      crearRepositorio()
    const servicio = new ServicioActualizarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar(comandoBase)

    expect(existeUbicacion).toHaveBeenCalledWith(1)
    expect(existeMuseoExterno).not.toHaveBeenCalled()
    expect(actualizar).toHaveBeenCalledWith(31, {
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

  it("actualiza una obra prestada con museo externo existente y sin fecha", async () => {
    const { repositorio, actualizar, existeMuseoExterno } = crearRepositorio()
    const servicio = new ServicioActualizarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      isOwned: false,
      ownerMuseumId: 5,
      displayDate: "",
    })

    expect(existeMuseoExterno).toHaveBeenCalledWith(5)
    expect(actualizar).toHaveBeenCalledWith(
      31,
      expect.objectContaining({
        isOwned: false,
        ownerMuseumId: 5,
        displayDate: null,
      }),
    )
    expect(resultado.ok).toBe(true)
  })

  it("rechaza tipo inválido, año fuera de rango y valor asegurado negativo", async () => {
    const { repositorio, actualizar } = crearRepositorio()
    const servicio = new ServicioActualizarObra({
      repositorioObras: repositorio,
    })

    const resultado = await servicio.ejecutar({
      ...comandoBase,
      type: "installation",
      creationYear: 0,
      insuredValue: -1,
    })

    expect(resultado.ok).toBe(false)
    if (resultado.ok || resultado.codigo !== "validacion") return
    expect(resultado.errores.type).toBe(MENSAJE_TIPO_OBRA_INVALIDO)
    expect(resultado.errores.creationYear).toBe(MENSAJE_ANIO_OBRA_INVALIDO)
    expect(resultado.errores.insuredValue).toBe(
      MENSAJE_VALOR_ASEGURADO_INVALIDO,
    )
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("rechaza obra propia con museo externo y obra prestada sin museo", async () => {
    const { repositorio, actualizar } = crearRepositorio()
    const servicio = new ServicioActualizarObra({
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
    expect(actualizar).not.toHaveBeenCalled()
  })

  it("rechaza ubicación vacía o inexistente y museo externo inexistente", async () => {
    const { repositorio: repoVacio, actualizar: actualizarVacio } =
      crearRepositorio()
    const servidorVacio = new ServicioActualizarObra({
      repositorioObras: repoVacio,
    })
    const sinUbicacion = await servidorVacio.ejecutar({
      ...comandoBase,
      locationId: null,
    })
    expect(sinUbicacion.ok).toBe(false)
    if (!sinUbicacion.ok && sinUbicacion.codigo === "validacion") {
      expect(sinUbicacion.errores.locationId).toBe(
        MENSAJE_UBICACION_OBRA_REQUERIDA,
      )
    }
    expect(actualizarVacio).not.toHaveBeenCalled()

    const { repositorio: repoInexistente, actualizar: actualizarInexistente } =
      crearRepositorio({ existeUbicacion: false })
    const servicioInexistente = new ServicioActualizarObra({
      repositorioObras: repoInexistente,
    })
    const ubicacionInexistente =
      await servicioInexistente.ejecutar(comandoBase)
    expect(ubicacionInexistente.ok).toBe(false)
    if (
      !ubicacionInexistente.ok &&
      ubicacionInexistente.codigo === "validacion"
    ) {
      expect(ubicacionInexistente.errores.locationId).toBe(
        MENSAJE_UBICACION_OBRA_NO_EXISTE,
      )
    }
    expect(actualizarInexistente).not.toHaveBeenCalled()

    const { repositorio: repoMuseo, actualizar: actualizarMuseo } =
      crearRepositorio({ existeMuseoExterno: false })
    const servicioMuseo = new ServicioActualizarObra({
      repositorioObras: repoMuseo,
    })
    const museoInexistente = await servicioMuseo.ejecutar({
      ...comandoBase,
      isOwned: false,
      ownerMuseumId: 99,
    })
    expect(museoInexistente.ok).toBe(false)
    if (!museoInexistente.ok && museoInexistente.codigo === "validacion") {
      expect(museoInexistente.errores.ownerMuseumId).toBe(
        MENSAJE_MUSEO_OBRA_NO_EXISTE,
      )
    }
    expect(actualizarMuseo).not.toHaveBeenCalled()
  })

  it("informa obra inexistente con id inválido, ausente o borrada al guardar", async () => {
    const servicio = new ServicioActualizarObra({
      repositorioObras: crearRepositorio().repositorio,
    })
    expect(await servicio.ejecutar({ ...comandoBase, id: "abc" })).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
    })
    expect(await servicio.ejecutar({ ...comandoBase, id: 0 })).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
    })

    const { repositorio, actualizar } = crearRepositorio({ existe: false })
    const servicioAusente = new ServicioActualizarObra({
      repositorioObras: repositorio,
    })
    const ausente = await servicioAusente.ejecutar(comandoBase)
    expect(ausente).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
    })
    expect(actualizar).not.toHaveBeenCalled()

    const { repositorio: repoBorrada, actualizar: actualizarBorrada } =
      crearRepositorio({ actualizarDevuelveNull: true })
    const servicioBorrada = new ServicioActualizarObra({
      repositorioObras: repoBorrada,
    })
    expect(await servicioBorrada.ejecutar(comandoBase)).toEqual({
      ok: false,
      codigo: "no_encontrado",
      mensaje: MENSAJE_OBRA_NO_ENCONTRADA,
    })
    expect(actualizarBorrada).toHaveBeenCalled()
  })
})
