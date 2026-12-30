import { beforeEach, describe, expect, it, vi } from "vitest"
import { loanItems } from "@/database/schema"
import type {
  AccionItemPrestamo,
  EstadoConvenio,
  EstadoItemPrestamo,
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

import { RepositorioPrestamosDrizzle } from "./repositorio-prestamos-drizzle"

function cadenaBloqueo(resultado: unknown) {
  const cadena = {
    from: vi.fn(),
    innerJoin: vi.fn(),
    where: vi.fn(),
    limit: vi.fn(),
    for: vi.fn(),
  }
  cadena.from.mockReturnValue(cadena)
  cadena.innerJoin.mockReturnValue(cadena)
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
  actualizacion?: unknown[]
  relectura?: unknown[]
}) {
  const cadenaBloqueoMock = cadenaBloqueo(opciones.bloqueo)
  const selectMock = vi.fn().mockReturnValueOnce(cadenaBloqueoMock)
  if (opciones.relectura) {
    selectMock.mockReturnValueOnce(cadenaRelectura(opciones.relectura))
  }
  const cadenaActualizacionMock = cadenaActualizacion(
    opciones.actualizacion ?? [],
  )
  const updateMock = vi.fn(() => cadenaActualizacionMock)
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
    cadenaActualizacionMock,
  }
}

const filaFormalizada = {
  agreementStatus: "formalized",
  itemStatus: "requested",
}

describe("RepositorioPrestamosDrizzle", () => {
  beforeEach(() => {
    obtenerDbMock.mockReset()
  })

  describe("gestionarItemPrestamo", () => {
    it("registra recepción de un ítem solicitado con bloqueo y fecha del sistema", async () => {
      const {
        transactionMock,
        cadenaBloqueoMock,
        updateMock,
        cadenaActualizacionMock,
      } = crearTransaccion({
        bloqueo: [filaFormalizada],
        actualizacion: [
          { receivedAt: new Date("2026-03-02T10:00:00.000Z") },
        ],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "recepcion")

      expect(transactionMock).toHaveBeenCalledTimes(1)
      expect(cadenaBloqueoMock.for).toHaveBeenCalledWith("update")
      expect(updateMock).toHaveBeenCalledTimes(1)
      expect(updateMock).toHaveBeenCalledWith(loanItems)
      expect(cadenaActualizacionMock.set).toHaveBeenCalledWith({
        status: "received",
        receivedAt: expect.any(Date),
        returnedAt: null,
      })
      expect(cadenaActualizacionMock.where).toHaveBeenCalled()
      expect(cadenaActualizacionMock.returning).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "actualizado",
        receivedAt: "2026-03-02T10:00:00.000Z",
        returnedAt: null,
      })
    })

    it("registra recepción de un ítem en tránsito", async () => {
      const { cadenaActualizacionMock } = crearTransaccion({
        bloqueo: [{ ...filaFormalizada, itemStatus: "in_transit" }],
        actualizacion: [{ receivedAt: "2026-03-02T10:00:00.000Z" }],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "recepcion")

      expect(cadenaActualizacionMock.set).toHaveBeenCalledWith({
        status: "received",
        receivedAt: expect.any(Date),
        returnedAt: null,
      })
      expect(resultado).toEqual({
        estado: "actualizado",
        receivedAt: "2026-03-02T10:00:00.000Z",
        returnedAt: null,
      })
    })

    it("verifica un ítem recibido conservando su fecha de recepción", async () => {
      const {
        cadenaBloqueoMock,
        updateMock,
        cadenaActualizacionMock,
      } = crearTransaccion({
        bloqueo: [{ ...filaFormalizada, itemStatus: "received" }],
        actualizacion: [
          { receivedAt: new Date("2026-03-02T10:00:00.000Z") },
        ],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "verificacion")

      expect(cadenaBloqueoMock.for).toHaveBeenCalledWith("update")
      expect(updateMock).toHaveBeenCalledWith(loanItems)
      expect(cadenaActualizacionMock.set).toHaveBeenCalledWith({
        status: "verified",
      })
      expect(cadenaActualizacionMock.returning).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "actualizado",
        receivedAt: "2026-03-02T10:00:00.000Z",
        returnedAt: null,
      })
    })

    it("devuelve no encontrado si el ítem no existe o no pertenece al convenio", async () => {
      const { updateMock } = crearTransaccion({ bloqueo: [] })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 999, "recepcion")

      expect(resultado).toEqual({ estado: "no_encontrado" })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it.each<EstadoConvenio>([
      "requested",
      "approved",
      "rejected",
      "closed",
    ])("rechaza ítems si el convenio está en estado %s", async (estadoConvenio) => {
      const { updateMock } = crearTransaccion({
        bloqueo: [{ ...filaFormalizada, agreementStatus: estadoConvenio }],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "recepcion")

      expect(resultado).toEqual({
        estado: "convenio_no_formalizado",
        estadoConvenio,
      })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it.each<EstadoItemPrestamo>([
      "received",
      "verified",
      "returned",
      "rejected",
    ])("rechaza recepción de un ítem en estado %s", async (estadoItem) => {
      const { updateMock } = crearTransaccion({
        bloqueo: [{ ...filaFormalizada, itemStatus: estadoItem }],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "recepcion")

      expect(resultado).toEqual({ estado: "item_estado_invalido", estadoItem })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it.each<EstadoItemPrestamo>([
      "requested",
      "in_transit",
      "verified",
      "returned",
      "rejected",
    ])("rechaza verificación de un ítem en estado %s", async (estadoItem) => {
      const { updateMock } = crearTransaccion({
        bloqueo: [{ ...filaFormalizada, itemStatus: estadoItem }],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "verificacion")

      expect(resultado).toEqual({ estado: "item_estado_invalido", estadoItem })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it("revalida el estado del ítem si la actualización condicional no afecta filas", async () => {
      const { selectMock, cadenaActualizacionMock } = crearTransaccion({
        bloqueo: [filaFormalizada],
        actualizacion: [],
        relectura: [{ status: "verified" }],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "recepcion")

      expect(selectMock).toHaveBeenCalledTimes(2)
      expect(cadenaActualizacionMock.where).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "item_estado_invalido",
        estadoItem: "verified",
      })
    })

    it("devuelve no encontrado si el ítem desaparece antes de revalidar estado", async () => {
      crearTransaccion({
        bloqueo: [filaFormalizada],
        actualizacion: [],
        relectura: [],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "recepcion")

      expect(resultado).toEqual({ estado: "no_encontrado" })
    })

    it.each<"received" | "verified">(["received", "verified"])(
      "registra la devolución de un ítem en estado %s con fecha del sistema",
      async (itemStatus) => {
        const recibidoEn = "2026-03-02T10:00:00.000Z"
        const {
          cadenaBloqueoMock,
          updateMock,
          cadenaActualizacionMock,
        } = crearTransaccion({
          bloqueo: [
            {
              ...filaFormalizada,
              itemStatus,
              receivedAt: new Date(recibidoEn),
            },
          ],
          actualizacion: [
            {
              receivedAt: new Date(recibidoEn),
              returnedAt: new Date("2026-06-29T15:30:00.000Z"),
            },
          ],
        })

        const resultado = await new RepositorioPrestamosDrizzle()
          .gestionarItemPrestamo(7, 12, "devolucion")

        expect(cadenaBloqueoMock.for).toHaveBeenCalledWith("update")
        expect(updateMock).toHaveBeenCalledWith(loanItems)
        expect(cadenaActualizacionMock.set).toHaveBeenCalledWith({
          status: "returned",
          returnedAt: expect.any(Date),
        })
        expect(cadenaActualizacionMock.where).toHaveBeenCalled()
        expect(cadenaActualizacionMock.returning).toHaveBeenCalled()
        expect(resultado).toEqual({
          estado: "actualizado",
          receivedAt: recibidoEn,
          returnedAt: "2026-06-29T15:30:00.000Z",
        })
      },
    )

    it.each<EstadoConvenio>([
      "requested",
      "approved",
      "rejected",
      "closed",
    ])(
      "rechaza devoluciones si el convenio está en estado %s",
      async (estadoConvenio) => {
        const { updateMock } = crearTransaccion({
          bloqueo: [
            {
              ...filaFormalizada,
              agreementStatus: estadoConvenio,
              itemStatus: "verified",
              receivedAt: new Date("2026-03-02T10:00:00.000Z"),
            },
          ],
        })

        const resultado = await new RepositorioPrestamosDrizzle()
          .gestionarItemPrestamo(7, 12, "devolucion")

        expect(resultado).toEqual({
          estado: "convenio_no_formalizado",
          estadoConvenio,
        })
        expect(updateMock).not.toHaveBeenCalled()
      },
    )

    it.each<EstadoItemPrestamo>([
      "requested",
      "in_transit",
      "returned",
      "rejected",
    ])(
      "rechaza devolución de un ítem en estado %s",
      async (estadoItem) => {
        const { updateMock } = crearTransaccion({
          bloqueo: [
            {
              ...filaFormalizada,
              itemStatus: estadoItem,
              receivedAt: new Date("2026-03-02T10:00:00.000Z"),
            },
          ],
        })

        const resultado = await new RepositorioPrestamosDrizzle()
          .gestionarItemPrestamo(7, 12, "devolucion")

        expect(resultado).toEqual({
          estado: "item_estado_invalido",
          estadoItem,
        })
        expect(updateMock).not.toHaveBeenCalled()
      },
    )

    it("rechaza devolver un ítem sin fecha de recepción", async () => {
      const { updateMock } = crearTransaccion({
        bloqueo: [
          { ...filaFormalizada, itemStatus: "received", receivedAt: null },
        ],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "devolucion")

      expect(resultado).toEqual({ estado: "item_sin_recepcion" })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it("rechaza la devolución si la fecha del sistema es anterior a la recepción", async () => {
      const { updateMock } = crearTransaccion({
        bloqueo: [
          {
            ...filaFormalizada,
            itemStatus: "verified",
            receivedAt: new Date("2999-01-01T00:00:00.000Z"),
          },
        ],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "devolucion")

      expect(resultado).toEqual({ estado: "fechas_invalidas" })
      expect(updateMock).not.toHaveBeenCalled()
    })

    it("revalida el estado del ítem si la devolución condicional no afecta filas", async () => {
      const { selectMock, cadenaActualizacionMock } = crearTransaccion({
        bloqueo: [
          {
            ...filaFormalizada,
            itemStatus: "received",
            receivedAt: new Date("2026-03-02T10:00:00.000Z"),
          },
        ],
        actualizacion: [],
        relectura: [{ status: "returned" }],
      })

      const resultado = await new RepositorioPrestamosDrizzle()
        .gestionarItemPrestamo(7, 12, "devolucion")

      expect(selectMock).toHaveBeenCalledTimes(2)
      expect(cadenaActualizacionMock.where).toHaveBeenCalled()
      expect(resultado).toEqual({
        estado: "item_estado_invalido",
        estadoItem: "returned",
      })
    })

    it("falla si la actualización no devuelve fecha de recepción", async () => {
      crearTransaccion({
        bloqueo: [filaFormalizada],
        actualizacion: [{ receivedAt: null }],
      })

      await expect(
        new RepositorioPrestamosDrizzle().gestionarItemPrestamo(
          7,
          12,
          "recepcion",
        ),
      ).rejects.toThrow("No se pudo registrar la fecha de recepción")
    })

    it("falla si la actualización de devolución no devuelve fecha de devolución", async () => {
      crearTransaccion({
        bloqueo: [
          {
            ...filaFormalizada,
            itemStatus: "received",
            receivedAt: new Date("2026-03-02T10:00:00.000Z"),
          },
        ],
        actualizacion: [
          {
            receivedAt: new Date("2026-03-02T10:00:00.000Z"),
            returnedAt: null,
          },
        ],
      })

      await expect(
        new RepositorioPrestamosDrizzle().gestionarItemPrestamo(
          7,
          12,
          "devolucion",
        ),
      ).rejects.toThrow("No se pudo registrar la fecha de devolución")
    })

    it.each<AccionItemPrestamo>(["recepcion", "verificacion", "devolucion"])(
      "propaga errores inesperados de la transacción en %s",
      async (accion) => {
        const transactionMock = vi
          .fn()
          .mockRejectedValue(new Error("Falla DB"))
        obtenerDbMock.mockReturnValue({ transaction: transactionMock })

        await expect(
          new RepositorioPrestamosDrizzle().gestionarItemPrestamo(
            7,
            12,
            accion,
          ),
        ).rejects.toThrow("Falla DB")
      },
    )
  })
})
