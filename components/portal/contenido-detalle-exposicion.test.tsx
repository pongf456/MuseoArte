import { render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { ExposicionDetalle } from "@/modules/catalogo"
import { ContenidoDetalleExposicion } from "./contenido-detalle-exposicion"

const { notFoundMock, obtenerDetalleExposicionMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND")
  }),
  obtenerDetalleExposicionMock: vi.fn(),
}))

vi.mock("next/navigation", () => ({
  notFound: notFoundMock,
}))

vi.mock("next/cache", () => ({
  io: vi.fn(async () => {}),
}))

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}))

vi.mock("@/modules/catalogo", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/modules/catalogo")>()
  return { ...actual, obtenerDetalleExposicion: obtenerDetalleExposicionMock }
})

const detalle: ExposicionDetalle = {
  id: 7,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obras: [],
}

beforeEach(() => {
  notFoundMock.mockClear()
  obtenerDetalleExposicionMock.mockReset()
})

describe("ContenidoDetalleExposicion", () => {
  it("consulta la exposición por id y renderiza su detalle", async () => {
    obtenerDetalleExposicionMock.mockResolvedValue(detalle)

    const elemento = await ContenidoDetalleExposicion({
      params: Promise.resolve({ id: "7" }),
    })
    render(elemento)

    expect(obtenerDetalleExposicionMock).toHaveBeenCalledWith(7)
    expect(
      screen.getByRole("heading", { level: 1, name: "Luz y materia" }),
    ).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "Comprar entrada" })
        .getAttribute("href"),
    ).toBe("/entradas/comprar")
  })

  it("llama a notFound con un id no numérico sin consultar el repositorio", async () => {
    await expect(
      ContenidoDetalleExposicion({
        params: Promise.resolve({ id: "abc" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND")

    expect(notFoundMock).toHaveBeenCalledTimes(1)
    expect(obtenerDetalleExposicionMock).not.toHaveBeenCalled()
  })

  it("llama a notFound cuando la exposición no existe", async () => {
    obtenerDetalleExposicionMock.mockResolvedValue(null)

    await expect(
      ContenidoDetalleExposicion({
        params: Promise.resolve({ id: "999" }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND")

    expect(obtenerDetalleExposicionMock).toHaveBeenCalledWith(999)
  })

  it("muestra mensaje comprensible si falla la consulta", async () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {})
    obtenerDetalleExposicionMock.mockRejectedValue(
      new Error("DATABASE_URL faltante"),
    )

    const elemento = await ContenidoDetalleExposicion({
      params: Promise.resolve({ id: "7" }),
    })
    render(elemento)

    expect(screen.getByRole("alert")).toBeTruthy()
    expect(
      screen.getByRole("heading", { name: "No pudimos cargar la exposición" }),
    ).toBeTruthy()
    expect(screen.queryByText(/DATABASE_URL/)).toBeNull()
    expect(
      screen
        .getByRole("link", { name: "Ir al catálogo" })
        .getAttribute("href"),
    ).toBe("/exposiciones")
    consoleError.mockRestore()
  })
})
