import { beforeEach, describe, expect, it, vi } from "vitest"

const { dbMock } = vi.hoisted(() => ({
  dbMock: {
    selectDistinct: vi.fn(),
    transaction: vi.fn(),
  },
}))

vi.mock("drizzle-orm/postgres", () => ({
  drizzle: () => dbMock,
}))

import { RepositorioObrasDrizzle } from "./repositorio-obras-drizzle"

process.env.DATABASE_URL = "postgres://localhost/museoarte-test"

function cadenaSelect(resultado: unknown[]) {
  const cadena = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    leftJoin: vi.fn(),
    where: vi.fn(),
    orderBy: vi.fn(),
    limit: vi.fn(),
  }
  cadena.from.mockReturnValue(cadena)
  cadena.innerJoin.mockReturnValue(cadena)
  cadena.leftJoin.mockReturnValue(cadena)
  cadena.where.mockReturnValue(cadena)
  cadena.orderBy.mockReturnValue(Promise.resolve(resultado))
  cadena.limit.mockReturnValue(Promise.resolve(resultado))
  return cadena
}

function cadenaUpdate(resultado: unknown[]) {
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

const filaObra = {
  id: 31,
  name: "Amanecer sobre la ciénaga",
  author: "Camila Rendón",
  type: "painting",
  artisticMovement: "Impresionismo",
  creationYear: 1897,
  conservationStatus: "Excelente",
  displayDate: "2026-02-01",
  insuredValue: "900000.00",
  isOwned: false,
  locationId: 2,
  locationName: "Bóveda Norte",
  ownerMuseumId: 5,
  ownerMuseumName: "Museo Nacional",
}

describe("RepositorioObrasDrizzle reubicación y tránsito", () => {
  beforeEach(() => {
    dbMock.selectDistinct.mockReset()
    dbMock.transaction.mockReset()
  })

  it("lista obras en tránsito sin duplicados con su ubicación actual", async () => {
    const cadena = cadenaSelect([
      {
        id: 31,
        name: "Amanecer sobre la ciénaga",
        author: "Camila Rendón",
        locationId: 1,
        locationName: "Sala Principal",
      },
    ])
    dbMock.selectDistinct.mockReturnValue(cadena)

    const resultado = await new RepositorioObrasDrizzle().listarEnTransito()

    expect(dbMock.selectDistinct).toHaveBeenCalled()
    expect(cadena.from).toHaveBeenCalled()
    expect(cadena.innerJoin).toHaveBeenCalledTimes(2)
    expect(cadena.where).toHaveBeenCalled()
    expect(resultado).toEqual([
      {
        id: 31,
        name: "Amanecer sobre la ciénaga",
        author: "Camila Rendón",
        location: { id: 1, name: "Sala Principal" },
      },
    ])
  })

  it("rechaza obras inexistentes, sin ítem activo u ubicación inválida", async () => {
    const repositorio = new RepositorioObrasDrizzle()

    const txInexistente = { select: vi.fn(), update: vi.fn() }
    txInexistente.select.mockReturnValueOnce(cadenaSelect([]))
    dbMock.transaction.mockImplementationOnce(async (cb) =>
      cb(txInexistente as never),
    )
    expect(await repositorio.reubicarEnTransito(999, 2)).toEqual({
      estado: "obra_no_encontrada",
    })
    expect(txInexistente.update).not.toHaveBeenCalled()

    const txSinTransito = { select: vi.fn(), update: vi.fn() }
    txSinTransito.select
      .mockReturnValueOnce(cadenaSelect([{ id: 31 }]))
      .mockReturnValueOnce(cadenaSelect([]))
    dbMock.transaction.mockImplementationOnce(async (cb) =>
      cb(txSinTransito as never),
    )
    expect(await repositorio.reubicarEnTransito(31, 2)).toEqual({
      estado: "no_en_transito",
    })
    expect(txSinTransito.update).not.toHaveBeenCalled()

    const txUbicacionInvalida = { select: vi.fn(), update: vi.fn() }
    txUbicacionInvalida.select
      .mockReturnValueOnce(cadenaSelect([{ id: 31 }]))
      .mockReturnValueOnce(cadenaSelect([{ artworkId: 31 }]))
      .mockReturnValueOnce(cadenaSelect([{ id: 2, type: "deposit" }]))
    dbMock.transaction.mockImplementationOnce(async (cb) =>
      cb(txUbicacionInvalida as never),
    )
    expect(await repositorio.reubicarEnTransito(31, 2)).toEqual({
      estado: "ubicacion_no_encontrada",
    })
    expect(txUbicacionInvalida.update).not.toHaveBeenCalled()
  })

  it("actualiza solo la ubicación de la obra en tránsito", async () => {
    const tx = { select: vi.fn(), update: vi.fn() }
    const actualizacion = cadenaUpdate([{ id: 31 }])
    tx.update.mockReturnValue(actualizacion)
    tx.select
      .mockReturnValueOnce(cadenaSelect([{ id: 31 }]))
      .mockReturnValueOnce(cadenaSelect([{ artworkId: 31 }]))
      .mockReturnValueOnce(cadenaSelect([{ id: 2, type: "vault" }]))
      .mockReturnValueOnce(cadenaSelect([filaObra]))
    dbMock.transaction.mockImplementationOnce(async (cb) => cb(tx as never))

    const resultado = await new RepositorioObrasDrizzle().reubicarEnTransito(
      31,
      2,
    )

    expect(tx.update).toHaveBeenCalledTimes(1)
    expect(actualizacion.set).toHaveBeenCalledWith({ locationId: 2 })
    expect(resultado.estado).toBe("reubicada")
    if (resultado.estado === "reubicada") {
      expect(resultado.obra.location).toEqual({ id: 2, name: "Bóveda Norte" })
    }
  })
})
