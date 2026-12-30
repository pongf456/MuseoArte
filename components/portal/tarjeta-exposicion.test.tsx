import { render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import type { ExposicionCatalogo } from "@/modules/catalogo/domain/exposicion"
import { TarjetaExposicion } from "./tarjeta-exposicion"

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

const temporal: ExposicionCatalogo = {
  id: 7,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
}

describe("TarjetaExposicion", () => {
  it("muestra título, tipo, fechas y precio base con enlace al detalle", () => {
    render(<TarjetaExposicion exposicion={temporal} />)

    const enlace = screen.getByRole("link")
    expect(enlace.getAttribute("href")).toBe("/exposiciones/7")
    expect(
      screen.getByRole("heading", { level: 3, name: "Luz y materia" }),
    ).toBeTruthy()
    expect(screen.getByText("Temporal")).toBeTruthy()
    expect(screen.getByText(/15 de marzo de 2026/)).toBeTruthy()
    expect(screen.getByText(/30 de junio de 2026/)).toBeTruthy()
    expect(screen.getByText(/25\.000/)).toBeTruthy()
  })

  it("no muestra fechas para exposiciones permanentes", () => {
    render(
      <TarjetaExposicion
        exposicion={{
          id: 9,
          title: "Colección permanente",
          type: "permanent",
          startDate: null,
          endDate: null,
          ticketPrice: 0,
        }}
      />,
    )

    expect(screen.getByText("Permanente")).toBeTruthy()
    expect(screen.getByText("Gratuita")).toBeTruthy()
    expect(screen.queryByText(/de 2026/)).toBeNull()
    expect(screen.queryByText(/–/)).toBeNull()
    expect(screen.getByRole("link").getAttribute("href")).toBe(
      "/exposiciones/9",
    )
  })
})
