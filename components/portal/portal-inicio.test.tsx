import { render, screen, within } from "@testing-library/react"
import type { AnchorHTMLAttributes } from "react"
import { describe, expect, it, vi } from "vitest"
import { INFORMACION_MUSEO } from "@/lib/portal/informacion-museo"
import { AccesosPrincipales } from "./accesos-principales"
import { HeroMuseo } from "./hero-museo"
import { InfoMuseo } from "./info-museo"
import { PortalFooter } from "./portal-footer"
import { PortalHeader } from "./portal-header"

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

describe("PortalHeader", () => {
  it("muestra la identidad y navegación principal", () => {
    render(<PortalHeader />)

    expect(screen.getByText("MuseoArte")).toBeTruthy()
    const nav = screen.getByRole("navigation", {
      name: "Navegación principal",
    })
    expect(within(nav).getByRole("link", { name: "Inicio" }).getAttribute("href")).toBe(
      "/",
    )
    expect(
      within(nav)
        .getByRole("link", { name: "Exposiciones" })
        .getAttribute("href"),
    ).toBe("/exposiciones")
    expect(
      within(nav)
        .getByRole("link", { name: "Consultar reserva" })
        .getAttribute("href"),
    ).toBe("/reservas/consultar")
  })
})

describe("HeroMuseo", () => {
  it("presenta la información del museo, horario y accesos principales", () => {
    render(<HeroMuseo />)

    expect(
      screen.getByRole("heading", { level: 1, name: "MuseoArte" }),
    ).toBeTruthy()
    expect(screen.getByText(INFORMACION_MUSEO.eslogan)).toBeTruthy()
    expect(screen.getByText("Horario de visita")).toBeTruthy()
    for (const item of INFORMACION_MUSEO.horario) {
      expect(screen.getByText(item.dias)).toBeTruthy()
      expect(screen.getByText(item.horas)).toBeTruthy()
    }
    expect(
      screen
        .getByRole("link", { name: "Comprar entradas" })
        .getAttribute("href"),
    ).toBe("/entradas/comprar")
    expect(
      screen
        .getByRole("link", { name: "Reservar visita guiada" })
        .getAttribute("href"),
    ).toBe("/visitas-guiadas/reservar")
  })
})

describe("AccesosPrincipales", () => {
  it("enlaza al catálogo, compra de entradas y reserva de visitas guiadas", () => {
    render(<AccesosPrincipales />)

    expect(
      screen
        .getByRole("link", { name: /Explora el catálogo/ })
        .getAttribute("href"),
    ).toBe("/exposiciones")
    expect(
      screen
        .getByRole("link", { name: /Compra tus entradas/ })
        .getAttribute("href"),
    ).toBe("/entradas/comprar")
    expect(
      screen
        .getByRole("link", { name: /Reserva una visita guiada/ })
        .getAttribute("href"),
    ).toBe("/visitas-guiadas/reservar")
  })
})

describe("InfoMuseo y PortalFooter", () => {
  it("muestra el texto institucional y los datos de contacto", () => {
    render(<InfoMuseo />)
    expect(
      screen.getByRole("heading", { name: "Sobre el museo" }),
    ).toBeTruthy()
    expect(
      screen.getByText(INFORMACION_MUSEO.textoInstitucional[0]),
    ).toBeTruthy()
  })

  it("muestra dirección, teléfono y correo en el pie", () => {
    render(<PortalFooter />)

    expect(screen.getByText(INFORMACION_MUSEO.direccion)).toBeTruthy()
    expect(
      screen
        .getByRole("link", { name: INFORMACION_MUSEO.telefono })
        .getAttribute("href"),
    ).toBe("tel:+576015550100")
    expect(
      screen
        .getByRole("link", { name: INFORMACION_MUSEO.correo })
        .getAttribute("href"),
    ).toBe("mailto:info@museoarte.org")
  })
})
