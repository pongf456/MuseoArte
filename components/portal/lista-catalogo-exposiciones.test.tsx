import { render, screen, within } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import type { ExposicionCatalogo } from "@/modules/catalogo"
import { EsqueletoCatalogoExposiciones } from "./esqueleto-catalogo-exposiciones"
import {
  EstadoCatalogoVacio,
  EstadoErrorCatalogo,
  EstadoSinResultados,
} from "./estado-catalogo-exposiciones"
import { ListaCatalogoExposiciones } from "./lista-catalogo-exposiciones"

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
    title: "Colección permanente",
    type: "permanent",
    startDate: null,
    endDate: null,
    ticketPrice: 0,
  },
]

describe("ListaCatalogoExposiciones", () => {
  it("lista temporales y permanentes con tipo, precio y enlace al detalle", () => {
    render(
      <ListaCatalogoExposiciones exposiciones={exposiciones} hayFiltros={false} />,
    )

    const temporal = screen.getByRole("link", { name: /Luz y materia/ })
    const permanente = screen.getByRole("link", {
      name: /Colección permanente/,
    })

    expect(temporal.getAttribute("href")).toBe("/exposiciones/1")
    expect(permanente.getAttribute("href")).toBe("/exposiciones/2")

    expect(within(temporal).getByText("Temporal")).toBeTruthy()
    expect(within(temporal).getByText(/15 de marzo de 2026/)).toBeTruthy()
    expect(within(temporal).getByText(/25\.000/)).toBeTruthy()

    expect(within(permanente).getByText("Permanente")).toBeTruthy()
    expect(within(permanente).getByText("Gratuita")).toBeTruthy()
  })

  it("no muestra fechas de inicio ni fin en exposiciones permanentes", () => {
    render(
      <ListaCatalogoExposiciones exposiciones={exposiciones} hayFiltros={false} />,
    )

    const permanente = screen.getByRole("link", {
      name: /Colección permanente/,
    })
    expect(within(permanente).queryByText(/2026/)).toBeNull()
    expect(within(permanente).queryByText(/–/)).toBeNull()
  })

  it("muestra estado sin resultados con Limpiar filtros cuando hay filtros", () => {
    render(<ListaCatalogoExposiciones exposiciones={[]} hayFiltros />)

    expect(
      screen.getByRole("heading", { name: "No encontramos exposiciones" }),
    ).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Limpiar filtros" }).getAttribute("href"),
    ).toBe("/exposiciones")
  })

  it("muestra estado de catálogo vacío sin acción de filtros cuando no hay filtros", () => {
    render(
      <ListaCatalogoExposiciones exposiciones={[]} hayFiltros={false} />,
    )

    expect(
      screen.getByRole("heading", {
        name: "Aún no hay exposiciones publicadas",
      }),
    ).toBeTruthy()
    expect(screen.queryByRole("link", { name: "Limpiar filtros" })).toBeNull()
  })
})

describe("estados del catálogo", () => {
  it("EstadoSinResultados enlaza a /exposiciones para limpiar filtros", () => {
    render(<EstadoSinResultados />)
    expect(
      screen.getByRole("link", { name: "Limpiar filtros" }).getAttribute("href"),
    ).toBe("/exposiciones")
  })

  it("EstadoCatalogoVacio explica que no hay exposiciones publicadas", () => {
    render(<EstadoCatalogoVacio />)
    expect(
      screen.getByText(/El museo está preparando su próxima programación/),
    ).toBeTruthy()
  })

  it("EstadoErrorCatalogo muestra mensaje comprensible sin detalles técnicos", () => {
    render(<EstadoErrorCatalogo />)

    expect(screen.getByRole("alert")).toBeTruthy()
    expect(
      screen.getByRole("heading", {
        name: "No pudimos cargar el catálogo de exposiciones",
      }),
    ).toBeTruthy()
    expect(screen.getByText(/Intenta de nuevo en unos minutos/)).toBeTruthy()
    expect(
      screen.getByRole("link", { name: "Ir al inicio" }).getAttribute("href"),
    ).toBe("/")
  })
})

describe("EsqueletoCatalogoExposiciones", () => {
  it("anuncia la carga del catálogo a lectores de pantalla", () => {
    render(<EsqueletoCatalogoExposiciones />)

    const estado = screen.getByRole("status")
    expect(estado.getAttribute("aria-busy")).toBe("true")
    expect(screen.getByText("Cargando catálogo de exposiciones…")).toBeTruthy()
  })
})
