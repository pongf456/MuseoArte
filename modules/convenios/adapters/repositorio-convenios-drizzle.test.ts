import { beforeEach, describe, expect, it, vi } from "vitest"
import type { SQL } from "drizzle-orm"
import { PgDialect } from "drizzle-orm/pg-core"
import { loanAgreements, loanItems } from "@/database/schema"
import {
  ErrorConvenioDuplicado,
  ErrorReferenciaPrestamoNoEncontrada,
} from "../domain/prestamo"

const { obtenerDbMock } = vi.hoisted(() => ({
  obtenerDbMock: vi.fn(),
}))

vi.mock("./cliente-drizzle", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./cliente-drizzle")>()
  return {
    ...actual,
    obtenerDb: () => obtenerDbMock(),
  }
})

import { RepositorioConveniosDrizzle } from "./repositorio-convenios-drizzle"

type Cadena = {
  from: ReturnType<typeof vi.fn>
  innerJoin: ReturnType<typeof vi.fn>
  where: ReturnType<typeof vi.fn>
  orderBy: ReturnType<typeof vi.fn>
  limit: ReturnType<typeof vi.fn>
}

function crearCadena(resultado: unknown): Cadena {
  const cadena = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
  }
  cadena.from.mockReturnValue(cadena)
  cadena.innerJoin.mockReturnValue(cadena)
  cadena.where.mockReturnValue(cadena)
  cadena.orderBy.mockReturnValue(Promise.resolve(resultado))
  cadena.limit.mockReturnValue(Promise.resolve(resultado))
  return cadena
}

const filaConvenio = {
  id: 7,
  status: "requested",
  startDate: "2026-03-01",
  endDate: "2026-06-30",
  externalMuseumId: 5,
  externalMuseumName: "Museo Nacional",
  exhibitionId: 3,
  exhibitionTitle: "Luz y materia",
  exhibitionType: "temporary",
}

function cadenaBloqueo(resultado: unknown) {
  const cadena = {
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    for: vi.fn(),
  }
  cadena.from.mockReturnValue(cadena)
  cadena.where.mockReturnValue(cadena)
  cadena.limit.mockReturnValue(cadena)
  cadena.for.mockReturnValue(Promise.resolve(resultado))
  return cadena
}

function cadenaRelectura(resultado: unknown) {
  const cadena = {
    from: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
  }
  cadena.from.mockReturnValue(cadena)
  cadena.where.mockReturnValue(cadena)
  cadena.limit.mockReturnValue(Promise.resolve(resultado))
  return cadena
}

function cadenaPendientes(resultado: unknown) {
  const cadena = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
  }
  cadena.from.mockReturnValue(cadena)
  cadena.innerJoin.mockReturnValue(cadena)
  cadena.where.mockReturnValue(cadena)
  cadena.orderBy.mockReturnValue(Promise.resolve(resultado))
  return cadena
}

function cadenaActualizacion(resultado: unknown) {
  const cadena = {
    set: vi.fn(),
    where: vi.fn(),
    returning: vi.fn(),
  }
  cadena.set.mockReturnValue(cadena)
  cadena.where.mockReturnValue(cadena)
  cadena.returning.mockReturnValue(Promise.resolve(resultado))
  return cadena
}

function crearTransaccion(opciones: {
  bloqueo: unknown[]
  pendientes?: unknown[]
  actualizaciones?: (unknown[] | undefined)[]
  relectura?: unknown[]
}) {
  const cadenaBloqueoMock = cadenaBloqueo(opciones.bloqueo)
  const cadenaPendientesMock = opciones.pendientes
    ? cadenaPendientes(opciones.pendientes)
    : null
  const cadenaRelecturaMock = opciones.relectura
    ? cadenaRelectura(opciones.relectura)
    : null
  const selectMock = vi.fn().mockReturnValueOnce(cadenaBloqueoMock)
  if (cadenaPendientesMock) {
    selectMock.mockReturnValueOnce(cadenaPendientesMock)
  }
  if (cadenaRelecturaMock) {
    selectMock.mockReturnValueOnce(cadenaRelecturaMock)
  }
  const actualizaciones = (opciones.actualizaciones ?? [[{ id: 7 }]]).map(
    (resultado) => cadenaActualizacion(resultado),
  )
  const updateMock = vi.fn()
  for (const cadena of actualizaciones) {
    updateMock.mockReturnValueOnce(cadena)
  }
  const transactionMock = vi.fn(
    async (
      callback: (tx: {
        select: typeof selectMock
        update: typeof updateMock
      }) => unknown,
    ) => callback({ select: selectMock, update: updateMock }),
  )
  obtenerDbMock.mockReturnValue({ transaction: transactionMock })
  return {
    transactionMock,
    selectMock,
    updateMock,
    cadenaBloqueoMock,
    cadenaPendientesMock,
    actualizaciones,
  }
}

describe("RepositorioConveniosDrizzle", () => {
  beforeEach(() => {
    obtenerDbMock.mockReset()
  })

  it("lista convenios mapeando museo, exposición y estado", async () => {
    const cadena = crearCadena([filaConvenio])
    obtenerDbMock.mockReturnValue({
      select: vi.fn(() => cadena),
    })

    const convenios = await new RepositorioConveniosDrizzle().listar()

    expect(convenios).toEqual([
      {
        id: 7,
        status: "requested",
        startDate: "2026-03-01",
        endDate: "2026-06-30",
        externalMuseum: { id: 5, name: "Museo Nacional" },
        exhibition: {
          id: 3,
          title: "Luz y materia",
          type: "temporary",
        },
      },
    ])
    expect(cadena.where).toHaveBeenCalledWith(undefined)
  })

  it("aplica filtros de estado, museo y exposición en la consulta", async () => {
    const cadena = crearCadena([filaConvenio])
    obtenerDbMock.mockReturnValue({
      select: vi.fn(() => cadena),
    })

    await new RepositorioConveniosDrizzle().listar({
      estado: "approved",
      externalMuseumId: 5,
      exhibitionId: 3,
    })

    const condicion = cadena.where.mock.calls[0]?.[0] as SQL
    expect(condicion).toBeDefined()
    const consulta = new PgDialect().sqlToQuery(condicion)
    expect(consulta.sql).toContain('"loan_agreements"."status" =')
    expect(consulta.sql).toContain('"loan_agreements"."external_museum_id" =')
    expect(consulta.sql).toContain('"loan_agreements"."exhibition_id" =')
    expect(consulta.params).toEqual(["approved", 5, 3])
  })

  it("busca por museo, exposición o id con texto normalizado sin tildes ni mayúsculas", async () => {
    const cadena = crearCadena([filaConvenio])
    obtenerDbMock.mockReturnValue({
      select: vi.fn(() => cadena),
    })

    await new RepositorioConveniosDrizzle().listar({
      busqueda: "  MUSEO ÑANDÚ  ",
    })

    const condicion = cadena.where.mock.calls[0]?.[0] as SQL
    const consulta = new PgDialect().sqlToQuery(condicion)
    expect(consulta.sql).toContain("translate(")
    expect(consulta.sql).toContain('"external_museums"."name"')
    expect(consulta.sql).toContain('"exhibitions"."title"')
    expect(consulta.sql).toContain('CAST("loan_agreements"."id" AS TEXT)')
    expect(consulta.sql).toContain("ILIKE")
    expect(consulta.params).toContain("%museo nandu%")
  })

  it("escapa comodines en la búsqueda y omite filtros vacíos", async () => {
    const cadena = crearCadena([filaConvenio])
    obtenerDbMock.mockReturnValue({
      select: vi.fn(() => cadena),
    })
    const repositorio = new RepositorioConveniosDrizzle()

    await repositorio.listar({ busqueda: "  " })
    expect(cadena.where).toHaveBeenLastCalledWith(undefined)

    await repositorio.listar({ busqueda: "100%_" })
    const condicion = cadena.where.mock.calls[1]?.[0] as SQL
    const consulta = new PgDialect().sqlToQuery(condicion)
    expect(consulta.params).toContain("%100\\%\\_%")
  })

  it("obtiene el detalle con sus ítems y fechas", async () => {
    const cadenaConvenio = crearCadena([
      { ...filaConvenio, signedAt: null },
    ])
    const cadenaItems = crearCadena([
      {
        artworkId: 12,
        artworkName: "Amanecer sobre la ciénaga",
        artworkAuthor: "Camila Rendón",
        status: "requested",
        receivedAt: null,
        returnedAt: null,
      },
    ])
    obtenerDbMock.mockReturnValue({
      select: vi
        .fn()
        .mockReturnValueOnce(cadenaConvenio)
        .mockReturnValueOnce(cadenaItems),
    })

    const detalle = await new RepositorioConveniosDrizzle().obtenerDetalle(7)

    expect(detalle).toEqual({
      id: 7,
      status: "requested",
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: null,
      externalMuseum: { id: 5, name: "Museo Nacional" },
      exhibition: { id: 3, title: "Luz y materia", type: "temporary" },
      items: [
        {
          artworkId: 12,
          artworkName: "Amanecer sobre la ciénaga",
          artworkAuthor: "Camila Rendón",
          status: "requested",
          receivedAt: null,
          returnedAt: null,
        },
      ],
    })
  })

  it("devuelve null si el convenio no existe", async () => {
    obtenerDbMock.mockReturnValue({
      select: vi.fn(() => crearCadena([])),
    })

    expect(
      await new RepositorioConveniosDrizzle().obtenerDetalle(99),
    ).toBeNull()
  })

  it("consulta obras solicitadas y devuelve lista vacía sin consultar", async () => {
    const selectMock = vi.fn()
    obtenerDbMock.mockReturnValue({ select: selectMock })
    const repositorio = new RepositorioConveniosDrizzle()

    expect(await repositorio.obtenerObras([])).toEqual([])
    expect(selectMock).not.toHaveBeenCalled()

    const cadena = crearCadena([
      { id: 10, name: "Amanecer", isOwned: false, ownerMuseumId: 5 },
    ])
    selectMock.mockReturnValue(cadena)
    const obras = await repositorio.obtenerObras([10])

    expect(obras).toEqual([
      { id: 10, name: "Amanecer", isOwned: false, ownerMuseumId: 5 },
    ])
    expect(selectMock).toHaveBeenCalledTimes(1)
  })

  it("crea convenio e ítems en una transacción con estado solicitado", async () => {
    const returningMock = vi.fn().mockResolvedValue([{ id: 9 }])
    const valuesConvenioMock = vi
      .fn()
      .mockReturnValue({ returning: returningMock })
    const valuesItemsMock = vi.fn().mockResolvedValue(undefined)
    const insertMock = vi
      .fn()
      .mockReturnValueOnce({ values: valuesConvenioMock })
      .mockReturnValueOnce({ values: valuesItemsMock })
    const transactionMock = vi.fn(
      async (callback: (tx: { insert: typeof insertMock }) => unknown) =>
        callback({ insert: insertMock }),
    )
    obtenerDbMock.mockReturnValue({ transaction: transactionMock })

    const resultado = await new RepositorioConveniosDrizzle().crearSolicitud({
      externalMuseumId: 5,
      exhibitionId: 3,
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      artworkIds: [10, 11],
    })

    expect(transactionMock).toHaveBeenCalledTimes(1)
    expect(insertMock).toHaveBeenNthCalledWith(1, loanAgreements)
    expect(valuesConvenioMock).toHaveBeenCalledWith({
      externalMuseumId: 5,
      exhibitionId: 3,
      status: "requested",
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: null,
    })
    expect(insertMock).toHaveBeenNthCalledWith(2, loanItems)
    expect(valuesItemsMock).toHaveBeenCalledWith([
      {
        loanAgreementId: 9,
        artworkId: 10,
        status: "requested",
        receivedAt: null,
        returnedAt: null,
      },
      {
        loanAgreementId: 9,
        artworkId: 11,
        status: "requested",
        receivedAt: null,
        returnedAt: null,
      },
    ])
    expect(resultado).toEqual({
      id: 9,
      externalMuseumId: 5,
      exhibitionId: 3,
      status: "requested",
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: null,
    })
  })

  it("traduce la violación de unicidad a ErrorConvenioDuplicado", async () => {
    const error = Object.assign(new Error("duplicado"), { code: "23505" })
    const transactionMock = vi.fn().mockRejectedValue(error)
    obtenerDbMock.mockReturnValue({ transaction: transactionMock })

    await expect(
      new RepositorioConveniosDrizzle().crearSolicitud({
        externalMuseumId: 5,
        exhibitionId: 3,
        startDate: "2026-03-01",
        endDate: "2026-06-30",
        artworkIds: [10],
      }),
    ).rejects.toBeInstanceOf(ErrorConvenioDuplicado)
  })

  it("traduce la violación de llave foránea a ErrorReferenciaPrestamoNoEncontrada", async () => {
    const error = Object.assign(new Error("fk"), {
      cause: { code: "23503" },
    })
    const transactionMock = vi.fn().mockRejectedValue(error)
    obtenerDbMock.mockReturnValue({ transaction: transactionMock })

    await expect(
      new RepositorioConveniosDrizzle().crearSolicitud({
        externalMuseumId: 5,
        exhibitionId: 3,
        startDate: "2026-03-01",
        endDate: "2026-06-30",
        artworkIds: [10],
      }),
    ).rejects.toBeInstanceOf(ErrorReferenciaPrestamoNoEncontrada)
  })

  describe("registrarRespuesta", () => {
    const filaBloqueo = {
      id: 7,
      status: "requested",
      externalMuseumId: 5,
      exhibitionId: 3,
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: null,
    }

    it("aprueba en transacción con bloqueo y condición de estado sin tocar ítems", async () => {
      const {
        transactionMock,
        cadenaBloqueoMock,
        updateMock,
        actualizaciones,
      } = crearTransaccion({ bloqueo: [filaBloqueo] })

      const resultado = await new RepositorioConveniosDrizzle().registrarRespuesta(
        7,
        "approved",
      )

      expect(transactionMock).toHaveBeenCalledTimes(1)
      expect(cadenaBloqueoMock.for).toHaveBeenCalledWith("update")
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(updateMock).toHaveBeenCalledWith(loanAgreements)
      expect(actualizaciones[0]!.set).toHaveBeenCalledWith({
        status: "approved",
      })
      expect(actualizaciones[0]!.returning).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "actualizado",
        convenio: {
          id: 7,
          externalMuseumId: 5,
          exhibitionId: 3,
          status: "approved",
          startDate: "2026-03-01",
          endDate: "2026-06-30",
          signedAt: null,
        },
      })
    })

    it("rechaza convenio y todos sus ítems en la misma transacción", async () => {
      const { updateMock, actualizaciones } = crearTransaccion({
        bloqueo: [filaBloqueo],
        actualizaciones: [[{ id: 7 }], undefined],
      })

      const resultado = await new RepositorioConveniosDrizzle().registrarRespuesta(
        7,
        "rejected",
      )

      expect(updateMock).toHaveBeenCalledTimes(2)
      expect(updateMock).toHaveBeenNthCalledWith(1, loanAgreements)
      expect(actualizaciones[0]!.set).toHaveBeenCalledWith({
        status: "rejected",
      })
      expect(updateMock).toHaveBeenNthCalledWith(2, loanItems)
      expect(actualizaciones[1]!.set).toHaveBeenCalledWith({
        status: "rejected",
      })
      expect(actualizaciones[1]!.where).toHaveBeenCalled()
      expect(resultado).toMatchObject({
        estado: "actualizado",
        convenio: { id: 7, status: "rejected" },
      })
    })

    it("devuelve no encontrado si el convenio no existe", async () => {
      const { updateMock } = crearTransaccion({ bloqueo: [] })

      const resultado = await new RepositorioConveniosDrizzle().registrarRespuesta(
        99,
        "approved",
      )

      expect(resultado).toEqual({ estado: "no_encontrado" })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it.each(["approved", "rejected", "formalized", "closed"] as const)(
      "devuelve estado inválido para convenio en %s",
      async (estadoActual) => {
        const { updateMock } = crearTransaccion({
          bloqueo: [{ ...filaBloqueo, status: estadoActual }],
        })

        const resultado =
          await new RepositorioConveniosDrizzle().registrarRespuesta(
            7,
            "approved",
          )

        expect(resultado).toEqual({ estado: "estado_invalido", estadoActual })
        expect(updateMock).not.toHaveBeenCalled()
      },
    )

    it("revalida estado si la actualización condicional no afecta filas", async () => {
      const { updateMock, selectMock } = crearTransaccion({
        bloqueo: [filaBloqueo],
        actualizaciones: [[]],
        relectura: [{ status: "rejected" }],
      })

      const resultado = await new RepositorioConveniosDrizzle().registrarRespuesta(
        7,
        "approved",
      )

      expect(selectMock).toHaveBeenCalledTimes(2)
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(resultado).toEqual({
        estado: "estado_invalido",
        estadoActual: "rejected",
      })
    })

    it("devuelve no encontrado si el convenio desaparece antes de revalidar estado", async () => {
      crearTransaccion({
        bloqueo: [filaBloqueo],
        actualizaciones: [[]],
        relectura: [],
      })

      const resultado = await new RepositorioConveniosDrizzle().registrarRespuesta(
        7,
        "approved",
      )

      expect(resultado).toEqual({ estado: "no_encontrado" })
    })

    it("propaga errores inesperados de la transacción", async () => {
      const transactionMock = vi.fn().mockRejectedValue(new Error("Falla DB"))
      obtenerDbMock.mockReturnValue({ transaction: transactionMock })

      await expect(
        new RepositorioConveniosDrizzle().registrarRespuesta(7, "approved"),
      ).rejects.toThrow("Falla DB")
    })
  })

  describe("formalizarConvenio", () => {
    const filaAprobada = {
      id: 7,
      status: "approved",
      externalMuseumId: 5,
      exhibitionId: 3,
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: null,
    }

    it("formaliza en transacción con bloqueo y actualiza estado y firma", async () => {
      const {
        transactionMock,
        cadenaBloqueoMock,
        updateMock,
        actualizaciones,
      } = crearTransaccion({ bloqueo: [filaAprobada] })

      const resultado = await new RepositorioConveniosDrizzle().formalizarConvenio(
        7,
        "2026-02-20",
      )

      expect(transactionMock).toHaveBeenCalledTimes(1)
      expect(cadenaBloqueoMock.for).toHaveBeenCalledWith("update")
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(updateMock).toHaveBeenCalledWith(loanAgreements)
      expect(actualizaciones[0]!.set).toHaveBeenCalledWith({
        status: "formalized",
        signedAt: "2026-02-20",
      })
      expect(actualizaciones[0]!.returning).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "actualizado",
        convenio: {
          id: 7,
          externalMuseumId: 5,
          exhibitionId: 3,
          status: "formalized",
          startDate: "2026-03-01",
          endDate: "2026-06-30",
          signedAt: "2026-02-20",
        },
      })
    })

    it("devuelve no encontrado si el convenio no existe", async () => {
      const { updateMock } = crearTransaccion({ bloqueo: [] })

      const resultado = await new RepositorioConveniosDrizzle().formalizarConvenio(
        99,
        "2026-02-20",
      )

      expect(resultado).toEqual({ estado: "no_encontrado" })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it.each(["requested", "rejected", "formalized", "closed"] as const)(
      "devuelve estado inválido para convenio en %s",
      async (estadoActual) => {
        const { updateMock } = crearTransaccion({
          bloqueo: [{ ...filaAprobada, status: estadoActual }],
        })

        const resultado =
          await new RepositorioConveniosDrizzle().formalizarConvenio(
            7,
            "2026-02-20",
          )

        expect(resultado).toEqual({ estado: "estado_invalido", estadoActual })
        expect(updateMock).not.toHaveBeenCalled()
      },
    )

    it("revalida estado si la actualización condicional no afecta filas", async () => {
      const { updateMock, selectMock } = crearTransaccion({
        bloqueo: [filaAprobada],
        actualizaciones: [[]],
        relectura: [{ status: "closed" }],
      })

      const resultado = await new RepositorioConveniosDrizzle().formalizarConvenio(
        7,
        "2026-02-20",
      )

      expect(selectMock).toHaveBeenCalledTimes(2)
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(resultado).toEqual({
        estado: "estado_invalido",
        estadoActual: "closed",
      })
    })

    it("devuelve no encontrado si el convenio desaparece antes de revalidar estado", async () => {
      crearTransaccion({
        bloqueo: [filaAprobada],
        actualizaciones: [[]],
        relectura: [],
      })

      const resultado = await new RepositorioConveniosDrizzle().formalizarConvenio(
        7,
        "2026-02-20",
      )

      expect(resultado).toEqual({ estado: "no_encontrado" })
    })

    it("propaga errores inesperados de la transacción", async () => {
      const transactionMock = vi.fn().mockRejectedValue(new Error("Falla DB"))
      obtenerDbMock.mockReturnValue({ transaction: transactionMock })

      await expect(
        new RepositorioConveniosDrizzle().formalizarConvenio(7, "2026-02-20"),
      ).rejects.toThrow("Falla DB")
    })
  })

  describe("cerrarConvenio", () => {
    const filaFormalizada = {
      id: 7,
      status: "formalized",
      externalMuseumId: 5,
      exhibitionId: 3,
      startDate: "2026-03-01",
      endDate: "2026-06-30",
      signedAt: "2026-02-20",
    }

    it("cierra en transacción con bloqueo y actualización condicional sin tocar ítems", async () => {
      const {
        transactionMock,
        cadenaBloqueoMock,
        cadenaPendientesMock,
        updateMock,
        actualizaciones,
      } = crearTransaccion({
        bloqueo: [filaFormalizada],
        pendientes: [],
      })

      const resultado = await new RepositorioConveniosDrizzle().cerrarConvenio(7)

      expect(transactionMock).toHaveBeenCalledTimes(1)
      expect(cadenaBloqueoMock.for).toHaveBeenCalledWith("update")
      expect(cadenaPendientesMock!.innerJoin).toHaveBeenCalled()
      expect(cadenaPendientesMock!.orderBy).toHaveBeenCalled()
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(updateMock).toHaveBeenCalledWith(loanAgreements)
      expect(actualizaciones[0]!.set).toHaveBeenCalledWith({
        status: "closed",
      })
      expect(actualizaciones[0]!.returning).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "actualizado",
        convenio: {
          id: 7,
          externalMuseumId: 5,
          exhibitionId: 3,
          status: "closed",
          startDate: "2026-03-01",
          endDate: "2026-06-30",
          signedAt: "2026-02-20",
        },
      })
    })

    it("devuelve ítems pendientes con nombre y estado sin cerrar el convenio", async () => {
      const { updateMock } = crearTransaccion({
        bloqueo: [filaFormalizada],
        pendientes: [
          { artworkId: 12, artworkName: "Amanecer", status: "received" },
          { artworkId: 13, artworkName: "Vigía", status: "verified" },
        ],
      })

      const resultado = await new RepositorioConveniosDrizzle().cerrarConvenio(7)

      expect(resultado).toEqual({
        estado: "items_pendientes",
        items: [
          { artworkId: 12, artworkName: "Amanecer", status: "received" },
          { artworkId: 13, artworkName: "Vigía", status: "verified" },
        ],
      })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it("devuelve no encontrado si el convenio no existe", async () => {
      const { updateMock } = crearTransaccion({ bloqueo: [] })

      const resultado = await new RepositorioConveniosDrizzle().cerrarConvenio(99)

      expect(resultado).toEqual({ estado: "no_encontrado" })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it.each(["requested", "approved", "rejected", "closed"] as const)(
      "devuelve estado inválido para convenio en %s",
      async (estadoActual) => {
        const { updateMock } = crearTransaccion({
          bloqueo: [{ ...filaFormalizada, status: estadoActual }],
        })

        const resultado = await new RepositorioConveniosDrizzle().cerrarConvenio(7)

        expect(resultado).toEqual({ estado: "estado_invalido", estadoActual })
        expect(updateMock).not.toHaveBeenCalled()
      },
    )

    it("revalida estado si la actualización condicional no afecta filas", async () => {
      const { updateMock, selectMock } = crearTransaccion({
        bloqueo: [filaFormalizada],
        pendientes: [],
        actualizaciones: [[]],
        relectura: [{ status: "closed" }],
      })

      const resultado = await new RepositorioConveniosDrizzle().cerrarConvenio(7)

      expect(selectMock).toHaveBeenCalledTimes(3)
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(resultado).toEqual({
        estado: "estado_invalido",
        estadoActual: "closed",
      })
    })

    it("devuelve no encontrado si el convenio desaparece antes de revalidar estado", async () => {
      crearTransaccion({
        bloqueo: [filaFormalizada],
        pendientes: [],
        actualizaciones: [[]],
        relectura: [],
      })

      const resultado = await new RepositorioConveniosDrizzle().cerrarConvenio(7)

      expect(resultado).toEqual({ estado: "no_encontrado" })
    })

    it("propaga errores inesperados de la transacción", async () => {
      const transactionMock = vi.fn().mockRejectedValue(new Error("Falla DB"))
      obtenerDbMock.mockReturnValue({ transaction: transactionMock })

      await expect(
        new RepositorioConveniosDrizzle().cerrarConvenio(7),
      ).rejects.toThrow("Falla DB")
    })
  })
})
