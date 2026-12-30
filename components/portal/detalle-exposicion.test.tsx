import { render, screen, within } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import type { ExposicionDetalle } from "@/modules/catalogo"
import { DetalleExposicion } from "./detalle-exposicion"
import { EsqueletoDetalleExposicion } from "./esqueleto-detalle-exposicion"
import {
  EstadoErrorDetalleExposicion,
  EstadoSinObras,
} from "./estado-detalle-exposicion"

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

const temporal: ExposicionDetalle = {
  id: 7,
  title: "Luz y materia",
  type: "temporary",
  startDate: "2026-03-15",
  endDate: "2026-06-30",
  ticketPrice: 25000,
  obras: [
    {
      id: 10,
      name: "Amanecer en la cordillera",
      author: "Rosa Vargas",
      type: "painting",
      creationYear: 1987,
      artisticMovement: "Paisajismo",
    },
    {
      id: 11,
      name: "Forma y silencio",
      author: "Carlos Méndez",
      type: "sculpture",
      creationYear: 2001,
      artisticMovement: "Modernismo",
    },
    {
      id: 12,
      name: "Memoria fragmentada",
      author: "Inés Rojas",
      type: "photography",
      creationYear: 2015,
      artisticMovement: "Fotografía documental",
    },
  ],
}

const permanente: ExposicionDetalle = {
  id: 9,
  title: "Colección permanente",
  type: "permanent",
  startDate: null,
  endDate: null,
  ticketPrice: 0,
  obras: [],
}

describe("DetalleExposicion", () => {
  it("muestra título, tipo, fechas, precio y acciones de compra y reserva", () => {
    render(<DetalleExposicion exposicion={temporal} />)

    expect(
      screen.getByRole("heading", { level: 1, name: "Luz y materia" }),
    ).toBeTruthy()
    expect(screen.getByText("Temporal")).toBeTruthy()
    expect(screen.getByText(/15 de marzo de 2026/)).toBeTruthy()
    expect(screen.getByText(/30 de junio de 2026/)).toBeTruthy()
    expect(screen.getByText(/25\.000/)).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "Comprar entrada" })
        .getAttribute("href"),
    ).toBe("/entradas/comprar")
    expect(
      screen
        .getByRole("link", { name: "Reservar visita guiada" })
        .getAttribute("href"),
    ).toBe("/visitas-guiadas/reservar")
    expect(
      screen
        .getByRole("link", { name: "Volver al catálogo" })
        .getAttribute("href"),
    ).toBe("/exposiciones")
  })

  it("muestra las obras con tipo en español y datos artísticos", () => {
    render(<DetalleExposicion exposicion={temporal} />)

    const pintura = screen.getByRole("heading", {
      level: 3,
      name: "Amanecer en la cordillera",
    }).closest("li") as HTMLElement
    expect(within(pintura).getByText("Pintura")).toBeTruthy()
    expect(within(pintura).getByText("Rosa Vargas")).toBeTruthy()
    expect(within(pintura).getByText("1987")).toBeTruthy()
    expect(within(pintura).getByText("Paisajismo")).toBeTruthy()

    const escultura = screen.getByRole("heading", {
      level: 3,
      name: "Forma y silencio",
    }).closest("li") as HTMLElement
    expect(within(escultura).getByText("Escultura")).toBeTruthy()
    expect(within(escultura).getByText("Carlos Méndez")).toBeTruthy()

    const fotografia = screen.getByRole("heading", {
      level: 3,
      name: "Memoria fragmentada",
    }).closest("li") as HTMLElement
    expect(within(fotografia).getByText("Fotografía")).toBeTruthy()
    expect(within(fotografia).getByText("Inés Rojas")).toBeTruthy()
  })

  it("no muestra fechas en exposiciones permanentes y usa precio Gratuita", () => {
    render(<DetalleExposicion exposicion={permanente} />)

    expect(screen.getByText("Permanente")).toBeTruthy()
    expect(screen.getByText("Exposición permanente")).toBeTruthy()
    expect(screen.getByText("Gratuita")).toBeTruthy()
    expect(screen.queryByText(/de 2026/)).toBeNull()
    expect(screen.queryByText(/–/)).toBeNull()
    expect(
      screen.getByRole("heading", {
        level: 3,
        name: "Esta exposición aún no tiene obras asociadas",
      }),
    ).toBeTruthy()
  })

  it("muestra estado vacío cuando la exposición no tiene obras asociadas", () => {
    render(<DetalleExposicion exposicion={{ ...temporal, obras: [] }} />)

    expect(
      screen.getByRole("heading", {
        name: "Esta exposición aún no tiene obras asociadas",
      }),
    ).toBeTruthy()
    expect(screen.queryByRole("list")).toBeNull()
    expect(
      screen.getByRole("heading", { level: 2, name: "Obras de la exposición" }),
    ).toBeTruthy()
  })
})

describe("estados del detalle de exposición", () => {
  it("EstadoErrorDetalleExposicion muestra mensaje comprensible sin detalles técnicos", () => {
    render(<EstadoErrorDetalleExposicion />)

    expect(screen.getByRole("alert")).toBeTruthy()
    expect(
      screen.getByRole("heading", { name: "No pudimos cargar la exposición" }),
    ).toBeTruthy()
    expect(screen.getByText(/Intenta\s+de nuevo en unos minutos/)).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: "Ir al catálogo" })
        .getAttribute("href"),
    ).toBe("/exposiciones")
  })

  it("EstadoSinObras explica que no hay obras asociadas", () => {
    render(<EstadoSinObras />)

    expect(
      screen.getByRole("heading", {
        name: "Esta exposición aún no tiene obras asociadas",
      }),
    ).toBeTruthy()
    expect(screen.getByText(/preparando la selección artística/)).toBeTruthy()
  })
})

describe("EsqueletoDetalleExposicion", () => {
  it("anuncia la carga del detalle a lectores de pantalla", () => {
    render(<EsqueletoDetalleExposicion />)

    const estado = screen.getByRole("status")
    expect(estado.getAttribute("aria-busy")).toBe("true")
    expect(screen.getByText("Cargando detalle de la exposición…")).toBeTruthy()
  })
})
