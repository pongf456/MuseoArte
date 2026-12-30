import { describe, expect, it } from "vitest"
import {
  getNavItems,
  isActiveHref,
  isAdminRole,
  resolveAdminRole,
} from "./navigation"

describe("navegación del backoffice", () => {
  it("filtra las secciones exactas del rol Operador", () => {
    expect(getNavItems("operator").map((item) => item.label)).toEqual([
      "Panel",
      "Taquilla",
      "Reservas",
      "Guías",
      "Horarios",
      "Visitas guiadas",
    ])
  })

  it("filtra las secciones exactas del rol Curador", () => {
    expect(getNavItems("curator").map((item) => item.label)).toEqual([
      "Panel",
      "Museos externos",
      "Ubicaciones",
      "Exposiciones",
      "Convenios",
    ])
  })

  it("filtra las secciones exactas del rol Encargado de inventario", () => {
    const items = getNavItems("inventory_manager")
    expect(items.map((item) => item.label)).toEqual([
      "Panel",
      "Obras",
      "Ubicaciones (consulta)",
    ])
    expect(items.find((item) => item.label === "Ubicaciones (consulta)")?.href).toBe(
      "/admin/ubicaciones"
    )
  })

  it("filtra las secciones exactas del rol Guía", () => {
    expect(getNavItems("guide").map((item) => item.label)).toEqual([
      "Panel",
      "Mis visitas",
      "Mis idiomas",
      "Mi horario",
    ])
  })

  it("sin rol solo deja el Panel", () => {
    expect(getNavItems(null).map((item) => item.label)).toEqual(["Panel"])
  })

  it("valida roles conocidos", () => {
    expect(isAdminRole("operator")).toBe(true)
    expect(isAdminRole("guide")).toBe(true)
    expect(isAdminRole("desconocido")).toBe(false)
    expect(isAdminRole(null)).toBe(false)
  })

  it("resuelve el rol solo en desarrollo", () => {
    expect(resolveAdminRole("operator", true)).toBe("operator")
    expect(resolveAdminRole("desconocido", true)).toBeNull()
    expect(resolveAdminRole(null, true)).toBeNull()
    expect(resolveAdminRole("operator", false)).toBeNull()
  })

  it("detecta la ruta activa", () => {
    expect(isActiveHref("/admin", "/admin")).toBe(true)
    expect(isActiveHref("/admin/taquilla", "/admin")).toBe(false)
    expect(isActiveHref("/admin/taquilla/venta", "/admin/taquilla")).toBe(true)
    expect(isActiveHref("/admin/taquilla", "/admin/taquilla")).toBe(true)
    expect(isActiveHref("/admin/taquillax", "/admin/taquilla")).toBe(false)
  })
})
