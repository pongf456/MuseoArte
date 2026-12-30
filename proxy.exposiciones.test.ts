// @vitest-environment node
import { NextRequest } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { proxy } from "./proxy"

const { obtenerDetalleExposicionMock } = vi.hoisted(() => ({
  obtenerDetalleExposicionMock: vi.fn(),
}))

vi.mock("@/modules/catalogo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/catalogo")>()
  return { ...actual, obtenerDetalleExposicion: obtenerDetalleExposicionMock }
})

function peticion(ruta: string) {
  return new NextRequest(new URL(ruta, "http://localhost"))
}

beforeEach(() => {
  obtenerDetalleExposicionMock.mockReset()
})

describe("proxy de detalle de exposición", () => {
  it("deja pasar el catálogo sin consultar exposiciones", async () => {
    const res = await proxy(peticion("/exposiciones"))

    expect(res.status).toBe(200)
    expect(res.headers.get("x-middleware-next")).toBe("1")
    expect(obtenerDetalleExposicionMock).not.toHaveBeenCalled()
  })

  it("responde 404 al reescribir a la ruta de no encontrada para ids inválidos", async () => {
    for (const ruta of [
      "/exposiciones/abc",
      "/exposiciones/0",
      "/exposiciones/-1",
      "/exposiciones/1.5",
    ]) {
      const res = await proxy(peticion(ruta))
      expect(res.status).toBe(404)
      expect(res.headers.get("x-middleware-rewrite")).toBe(
        "http://localhost/exposiciones/no-encontrada",
      )
    }
    expect(obtenerDetalleExposicionMock).not.toHaveBeenCalled()
  })

  it("responde 404 cuando la exposición no existe", async () => {
    obtenerDetalleExposicionMock.mockResolvedValue(null)

    const res = await proxy(peticion("/exposiciones/999"))

    expect(res.status).toBe(404)
    expect(res.headers.get("x-middleware-rewrite")).toBe(
      "http://localhost/exposiciones/no-encontrada",
    )
    expect(obtenerDetalleExposicionMock).toHaveBeenCalledWith(999)
  })

  it("deja pasar la exposición existente", async () => {
    obtenerDetalleExposicionMock.mockResolvedValue({
      id: 7,
      title: "Luz y materia",
      type: "temporary",
      startDate: "2026-03-15",
      endDate: "2026-06-30",
      ticketPrice: 25000,
      obras: [],
    })

    const res = await proxy(peticion("/exposiciones/7"))

    expect(res.status).toBe(200)
    expect(res.headers.get("x-middleware-next")).toBe("1")
    expect(obtenerDetalleExposicionMock).toHaveBeenCalledWith(7)
  })

  it("no bloquea el detalle si falla la consulta de existencia", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {})
    obtenerDetalleExposicionMock.mockRejectedValue(new Error("DB caída"))

    const res = await proxy(peticion("/exposiciones/7"))

    expect(res.status).toBe(200)
    expect(res.headers.get("x-middleware-next")).toBe("1")
    vi.restoreAllMocks()
  })

  it("deja pasar la ruta estática de no encontrada sin reescribirla", async () => {
    const res = await proxy(peticion("/exposiciones/no-encontrada"))

    expect(res.status).toBe(200)
    expect(res.headers.get("x-middleware-next")).toBe("1")
    expect(obtenerDetalleExposicionMock).not.toHaveBeenCalled()
  })

  it("sigue protegiendo /admin sin afectar el detalle público", async () => {
    const res = await proxy(peticion("/admin/taquilla"))

    expect(res.status).toBe(307)
    expect(res.headers.get("location")).toBe("http://localhost/admin/login")
  })
})
