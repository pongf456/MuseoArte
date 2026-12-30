import { render, screen } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import type { ExposicionCatalogo } from "@/modules/catalogo/domain/exposicion"
import { EsqueletoExposiciones } from "./esqueleto-exposiciones"
import { EstadoErrorExposiciones } from "./estado-exposiciones"
import { ListaExposicionesDestacadas } from "./lista-exposiciones-destacadas"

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

const exposiciones: ExposicionCatalogo[] = [
  {
    id: 1,
    title: "Luz y materia",
    type: "temporary",
    startDate: "2026-03-15",
    endDate: "2026-06-30",
    ticketPrice: 25000,
  },
  {
    id: 2,
    title: "Trazos del sur",
    type: "temporary",
    startDate: "2026-07-10",
    endDate: "2026-09-20",
    ticketPrice: 18000,
  },
]

describe("ListaExposicionesDestacadas", () => {
  it("renderiza una tarjeta enlazada por exposición", () => {
    render(<ListaExposicionesDestacadas exposiciones={exposiciones} />)

    const enlaces = screen.getAllByRole("link")
    expect(enlaces).toHaveLength(2)
    expect(enlaces[0].getAttribute("href")).toBe("/exposiciones/1")
    expect(enlaces[1].getAttribute("href")).toBe("/exposiciones/2")
    expect(screen.getByText("Luz y materia")).toBeTruthy()
    expect(screen.getByText("Trazos del sur")).toBeTruthy()
  })

  it("muestra estado vacío claro con enlace al catálogo", () => {
    render(<ListaExposicionesDestacadas exposiciones={[]} />)

    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Exposiciones en preparación",
      }),
    ).toBeTruthy()
    const enlace = screen.getByRole("link", { name: "Explorar el catálogo" })
    expect(enlace.getAttribute("href")).toBe("/exposiciones")
  })
})

describe("EstadoErrorExposiciones", () => {
  it("muestra un mensaje comprensible sin detalles técnicos y enlace al catálogo", () => {
    render(<EstadoErrorExposiciones />)

    expect(screen.getByRole("alert")).toBeTruthy()
    expect(
      screen.getByText("No pudimos cargar las exposiciones destacadas"),
    ).toBeTruthy()
    expect(screen.getByText(/Intenta de nuevo en unos minutos/)).toBeTruthy()
    expect(screen.getByRole("link", { name: "Ir al catálogo" }).getAttribute("href")).toBe(
      "/exposiciones",
    )
  })
})

describe("EsqueletoExposiciones", () => {
  it("anuncia la carga a lectores de pantalla", () => {
    render(<EsqueletoExposiciones />)

    const estado = screen.getByRole("status")
    expect(estado.getAttribute("aria-busy")).toBe("true")
    expect(screen.getByText("Cargando exposiciones destacadas…")).toBeTruthy()
  })
})
